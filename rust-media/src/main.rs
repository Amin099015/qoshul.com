// Qoşul B2B — Partnyor Media Servisi (100% Rust)
// Bölmə: Profil fotosu, Qalereya, Reels/Video idarəetməsi — Node.js frontend
// bu servisi Next.js rewrites (proxy) vasitəsilə /api/media/* altından çağırır.
//
// İş prinsipi:
//   * Sessiya: qosul_session cookie — Next.js (jose, HS256) tərəfindən imzalanmış JWT.
//     Rust tərəfdə eyni sirr (AUTH_SECRET) ilə əl ilə HS256 yoxlaması aparılır.
//   * Plan qapısı: /api/partner/subscription (Next.js daxili API) plan kodunu qaytarır —
//     PRO/ENTERPRISE = tam; STARTER = məhdud (Reels bağlı, şəkil limiti 6).
//   * Yüklənən fayllar diskdə ($QOSUL_MEDIA_DIR/files) saxlanılır, metadata store.json-da.
//   * Fayllar GET /api/media/file/{fileId} ilə (uuid — tapılmaz) təqdim olunur, Range dəstəklidir.

use axum::{
    body::Body,
    extract::{DefaultBodyLimit, Multipart, Path, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Json, Response},
    routing::{get, patch, post, put},
    Router,
};
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine as _;
use hmac::{Hmac, Mac};
use http::Request;
use hyper::body::Bytes;
use hyper::client::conn::http1;
use qrcode::QrCode;
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};
use tokio::net::TcpStream;
use uuid::Uuid;

// ---------------------------------------------------------------------------
// Konfiqurasiya və tiplər
// ---------------------------------------------------------------------------

struct AppState {
    media_dir: PathBuf,
    store: Mutex<Store>,
    secret: Vec<u8>,
    app_port: u16,
    plan_cache: Mutex<HashMap<String, (Tier, u64)>>, // partnerId -> (tier, unix_ts)
    contact_rate: Mutex<HashMap<String, Vec<u64>>>,    // IP -> sorğu vaxtları (10 dəqiqə)
}

#[derive(Serialize, Deserialize, Default, Clone)]
struct Store {
    partners: HashMap<String, PartnerMedia>,
    files: HashMap<String, FileMeta>,
    // /faq altındaki əlaqə formu — 100% Rust store
    #[serde(default)]
    contacts: Vec<ContactMessage>,
}

#[derive(Serialize, Deserialize, Default, Clone)]
struct PartnerMedia {
    profile_photo: Option<String>, // src URL (data:, /api/media/file/.., /demo/..)
    bio: String,
    gallery: Vec<GalleryItem>,
    reels: Vec<Reel>,
    // Sabit, unikal check-in QR tokeni — hər partnyor üçün ayrıca
    #[serde(default)]
    checkin_qr_token: Option<String>,
    #[serde(default)]
    partner_name: Option<String>,
    #[serde(default)]
    partner_type: Option<String>,
    // Müştəri QR-i oxuyub gəlişi təsdiqləyəndə yaranan qeydlər
    #[serde(default)]
    arrivals: Vec<Arrival>,
    // Depozit tələbi (tur partnyorları üçün — rezervasiya başına; /panel/turlar)
    #[serde(default)]
    deposit: Option<DepositSettings>,
    // Masalar və kabinetlər — fərdi depozit və statuslarla (/panel/mekan)
    #[serde(default)]
    spaces: Vec<SpaceItem>,
}

#[derive(Serialize, Deserialize, Clone)]
struct DepositSettings {
    enabled: bool,
    // AZN — adam başı və ya masa başı
    amount: f64,
    // Per: PERSON (adam başı) | TABLE (masa başı) | FIXED (ümumi)
    per: String,
    // Qısa şərt/qayda qeydi
    note: String,
}

// Kabinet (VIP otağı) və ya masa — fərdi idarəetmə və fərdi depozit üçün.
// Məkan & Masa (/panel/mekan) bölməsində idarə olunur.
// serialize: camelCase — frontend (SpacesManager, ictimai profil) eyni açarları oxuyur.
#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SpaceItem {
    id: String,
    // TABLE (masa) | CABINET (VIP kabineti)
    kind: String,
    // "Masa #4", "VIP Kabinet #1"
    label: String,
    // Zona: "Əsas zal", "Terrassa", "Açıq hava", "VIP kabinetlər"...
    zone: String,
    // Plan görünüşü (layout grid) üçün mövqe — zona daxilində sıra/sütun
    row: i64,
    col: i64,
    // Yerləşdirmə tutumu (masa başına nəfər)
    seats: i64,
    // FREE | RESERVED | OCCUPIED | CLOSED (Boş / Rezerv olunub / Dolu / Müvəqqəti bağlı)
    status: String,
    // Fərdi depozit tələbi — bu masa/kabinet üçün
    deposit_enabled: bool,
    deposit_amount: f64,
    deposit_note: String,
}

#[derive(Serialize, Deserialize, Clone)]
struct Arrival {
    id: String,
    name: String,
    phone: Option<String>,
    at: i64,
}

#[derive(Serialize, Deserialize, Clone)]
struct ContactMessage {
    id: String,
    name: String,
    email: String,
    company: Option<String>,
    subject: String,
    message: String,
    at: i64,
}

#[derive(Serialize, Deserialize, Clone)]
struct GalleryItem {
    id: String,
    src: String,
    caption: String,
    created_at: i64,
}

#[derive(Serialize, Deserialize, Clone)]
struct Reel {
    id: String,
    video: String, // /api/media/file/{id}
    mime: String,
    thumbnail: Option<String>,
    caption: String,
    link: String,
    views: i64,
    created_at: i64,
}

#[derive(Serialize, Deserialize, Clone)]
struct FileMeta {
    mime: String,
    ext: String,
    size: u64,
}

#[derive(Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
enum Tier {
    Full,
    Plus,
    Limited,
}

#[derive(Serialize)]
struct Limits {
    plan_code: String,
    tier: String,
    max_photos: usize,
    can_reels: bool,
}

// JWT claims — Next.js `src/lib/auth.ts` Session obyekti ilə eyni açarlar
#[derive(Deserialize)]
struct Claims {
    uid: String,
    role: String,
    #[serde(default, rename = "partnerId")]
    partner_id: Option<String>,
    kind: String,
    exp: u64,
}

fn now_unix() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

// ---------------------------------------------------------------------------
// Sessiya yoxlaması (jose HS256 uyğun)
// ---------------------------------------------------------------------------

fn cookie_value(headers: &HeaderMap, name: &str) -> Option<String> {
    for v in headers.get_all(header::COOKIE) {
        let s = v.to_str().ok()?;
        for pair in s.split(';') {
            let pair = pair.trim();
            if let Some(rest) = pair.strip_prefix(&format!("{name}=")) {
                return Some(rest.to_string());
            }
        }
    }
    None
}

fn b64url_decode(s: &str) -> Option<Vec<u8>> {
    URL_SAFE_NO_PAD.decode(s.as_bytes()).ok()
}

fn verify_session(token: &str, secret: &[u8]) -> Option<Claims> {
    let parts: Vec<&str> = token.split('.').collect();
    if parts.len() != 3 {
        return None;
    }
    let sig = b64url_decode(parts[2])?;
    let mut mac = Hmac::<Sha256>::new_from_slice(secret).ok()?;
    mac.update(format!("{}.{}", parts[0], parts[1]).as_bytes());
    mac.verify_slice(&sig).ok()?;
    let payload = b64url_decode(parts[1])?;
    let claims: Claims = serde_json::from_slice(&payload).ok()?;
    if claims.kind != "session" || claims.exp < now_unix() {
        return None;
    }
    Some(claims)
}

fn auth_partner(headers: &HeaderMap, secret: &[u8]) -> Result<String, Response> {
    let token = cookie_value(headers, "qosul_session").ok_or_else(|| err(StatusCode::UNAUTHORIZED, "Partnyor girişi tələb olunur."))?;
    let claims = verify_session(&token, secret).ok_or_else(|| err(StatusCode::UNAUTHORIZED, "Sessiya etibarsızdir — yenidən daxil olun."))?;
    if claims.role != "PARTNER_ADMIN" && claims.role != "PARTNER_STAFF" {
        return Err(err(StatusCode::FORBIDDEN, "Bu bölmə yalnız partnyorlar üçündür."));
    }
    claims.partner_id.ok_or_else(|| err(StatusCode::FORBIDDEN, "Partnyor profili tapilmadi."))
}

fn err(status: StatusCode, msg: &str) -> Response {
    (status, Json(serde_json::json!({ "error": msg }))).into_response()
}

// ---------------------------------------------------------------------------
// Plan yoxlaması — Next.js daxili API (/api/partner/subscription)
// ---------------------------------------------------------------------------

#[derive(Deserialize)]
struct SubscriptionResp {
    subscription: Option<SubInner>,
}

#[derive(Deserialize)]
struct SubInner {
    #[serde(default, rename = "planCode")]
    plan_code: Option<String>,
}

async fn plan_tier(state: &Arc<AppState>, headers: &HeaderMap) -> Tier {
    if let Some(partner_id) = cookie_partner_of(headers, &state.secret) {
        if let Some((tier, ts)) = state.plan_cache.lock().unwrap().get(&partner_id).copied() {
            if now_unix().saturating_sub(ts) < 60 {
                return tier;
            }
        }
    }
    let tier = tokio::time::timeout(std::time::Duration::from_secs(5), fetch_plan_tier(state, headers))
        .await
        .unwrap_or_else(|_| {
            eprintln!("[plan] daxili sorğu vaxtı bitdi — tam rejimə qayıdılır");
            Tier::Full
        });
    if let Some(partner_id) = cookie_partner_of(headers, &state.secret) {
        state.plan_cache.lock().unwrap().insert(partner_id, (tier, now_unix()));
    }
    tier
}

fn cookie_partner_of(headers: &HeaderMap, secret: &[u8]) -> Option<String> {
    let token = cookie_value(headers, "qosul_session")?;
    verify_session(&token, secret).and_then(|c| c.partner_id)
}

async fn fetch_plan_tier(state: &Arc<AppState>, headers: &HeaderMap) -> Tier {
    let port = state.app_port;
    let cookie = cookie_value(headers, "qosul_session").unwrap_or_default();
    let fut = async {
        use http_body_util::Empty;
        use hyper_util::rt::TokioIo;
        let stream = match TcpStream::connect(("127.0.0.1", port)).await {
            Ok(s) => s,
            Err(e) => {
                eprintln!("[plan] TCP bağlana bilmədi: {e}");
                return None;
            }
        };
        let io = TokioIo::new(stream);
        let (mut sender, conn) = match http1::Builder::new().handshake::<TokioIo<TcpStream>, Empty<Bytes>>(io).await {
            Ok(v) => v,
            Err(e) => {
                eprintln!("[plan] handshake xətası: {e}");
                return None;
            }
        };
        tokio::spawn(async move {
            let _ = conn.await;
        });
        let req = Request::builder()
            .method("GET")
            .uri("/api/partner/subscription")
            .header("host", format!("127.0.0.1:{port}"))
            .header("cookie", format!("qosul_session={cookie}"))
            .body(Empty::<Bytes>::new())
            .ok()?;
        let resp = match sender.send_request(req).await {
            Ok(r) => r,
            Err(e) => {
                eprintln!("[plan] sorğu xətası: {e}");
                return None;
            }
        };
        let status = resp.status();
        let body = match http_body_util::BodyExt::collect(resp.into_body()).await {
            Ok(b) => b.to_bytes(),
            Err(e) => {
                eprintln!("[plan] body xətası: {e}");
                return None;
            }
        };
        eprintln!("[plan] HTTP {status}, {} bayt", body.len());
        let parsed: SubscriptionResp = match serde_json::from_slice(&body) {
            Ok(p) => p,
            Err(e) => {
                eprintln!("[plan] JSON parse xətası: {e} — cavab: {}", String::from_utf8_lossy(&body[..body.len().min(400)]));
                return None;
            }
        };
        let code = parsed.subscription.and_then(|s| s.plan_code).unwrap_or_default();
        eprintln!("[plan] planCode = {code}");
        Some(match code.as_str() {
            "VENUE_PRO" | "TOUR_VIP" => Tier::Full,
            "VENUE_PLUS" | "TOUR_PRO" => Tier::Plus,
            _ => Tier::Limited,
        })
    };
    fut.await.unwrap_or(Tier::Limited)
}

fn limits_for(tier: Tier) -> Limits {
    match tier {
        Tier::Full => Limits { plan_code: "PRO".into(), tier: "full".into(), max_photos: 60, can_reels: true },
        Tier::Plus => Limits { plan_code: "PLUS".into(), tier: "plus".into(), max_photos: 30, can_reels: true },
        Tier::Limited => Limits { plan_code: "STANDART".into(), tier: "limited".into(), max_photos: 6, can_reels: false },
    }
}

// ---------------------------------------------------------------------------
// Daxili sorğu yardımcıları (Next.js API-si ilə konsensussuz yoxlamalar)
// ---------------------------------------------------------------------------

async fn internal_get(state: &Arc<AppState>, headers: &HeaderMap, path: &str) -> Option<Vec<u8>> {
    let port = state.app_port;
    let cookie = cookie_value(headers, "qosul_session").unwrap_or_default();
    let stream = match TcpStream::connect(("127.0.0.1", port)).await {
        Ok(s) => s,
        Err(e) => {
            eprintln!("[internal] TCP bağlana bilmədi: {e}");
            return None;
        }
    };
    let io = hyper_util::rt::TokioIo::new(stream);
    let (mut sender, conn) = match http1::Builder::new().handshake::<hyper_util::rt::TokioIo<TcpStream>, http_body_util::Empty<Bytes>>(io).await {
        Ok(v) => v,
        Err(e) => {
            eprintln!("[internal] handshake xətası: {e}");
            return None;
        }
    };
    tokio::spawn(async move {
        let _ = conn.await;
    });
    let req = Request::builder()
        .method("GET")
        .uri(path)
        .header("host", format!("127.0.0.1:{port}"))
        .header("cookie", format!("qosul_session={cookie}"))
        .body(http_body_util::Empty::<Bytes>::new())
        .ok()?;
    let resp = sender.send_request(req).await.ok()?;
    let body = http_body_util::BodyExt::collect(resp.into_body()).await.ok()?.to_bytes();
    Some(body.to_vec())
}

#[derive(Deserialize)]
struct PartnerInfoResp {
    partner: Option<PartnerInfoInner>,
}

#[derive(Deserialize)]
struct PartnerInfoInner {
    name: Option<String>,
    #[serde(rename = "type")]
    kind: Option<String>,
}

/// Partnyorun adını və tipini Next.js dashboard API-sindən alır (yalnız token yaradılarkən).
async fn fetch_partner_info(state: &Arc<AppState>, headers: &HeaderMap) -> (Option<String>, Option<String>) {
    let Some(body) = internal_get(state, headers, "/api/partner/dashboard").await else {
        return (None, None);
    };
    match serde_json::from_slice::<PartnerInfoResp>(&body) {
        Ok(parsed) => {
            let inner = parsed.partner.unwrap_or(PartnerInfoInner { name: None, kind: None });
            (inner.name, inner.kind)
        }
        Err(e) => {
            eprintln!("[checkin] partner məlumatı oxuna bilmədi: {e}");
            (None, None)
        }
    }
}

fn qr_payload(token: &str) -> String {
    let base = std::env::var("QOSUL_PUBLIC_URL").unwrap_or_else(|_| "https://qosul.app".to_string());
    format!("{}/checkin/{}", base.trim_end_matches('/'), token)
}

/// Sabit token: HMAC-SHA256(partnerId, QOSUL_CHECKIN_SECRET) → 32 heks simvol.
/// random yox, deterministikdir: instance restart/deploy zamanı çap edilmiş QR pozulmur.
fn checkin_token_for(partner_id: &str) -> String {
    let secret = std::env::var("QOSUL_CHECKIN_SECRET").unwrap_or_else(|_| "qosul-checkin-v1".to_string());
    let mut mac = Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC açarı yaradıla bilmədi");
    let msg = format!("qosul:checkin:{partner_id}");
    mac.update(msg.as_bytes());
    let out = mac.finalize().into_bytes();
    out[..16].iter().map(|b| format!("{b:02x}")).collect()
}

/// Sabit check-in tokenini qaytarır; yoxdursa yaradır (partnyor adı/type ilə birgə saxlayır).
async fn ensure_checkin(
    state: &Arc<AppState>,
    headers: &HeaderMap,
    partner_id: &str,
) -> Result<(String, Vec<Arrival>, Option<String>, Option<String>), Response> {
    let existing = {
        let store = state.store.lock().unwrap();
        store.partners.get(partner_id).map(|pm| {
            (
                pm.checkin_qr_token.clone(),
                pm.arrivals.clone(),
                pm.partner_name.clone(),
                pm.partner_type.clone(),
            )
        })
    };
    if let Some((Some(token), arrivals, name, kind)) = existing {
        return Ok((token, arrivals, name, kind));
    }

    let (name, kind) = fetch_partner_info(state, headers).await;
    let token = checkin_token_for(partner_id);
    let arrivals;
    {
        let mut store = state.store.lock().unwrap();
        let pm = store.partners.entry(partner_id.to_string()).or_default();
        if let Some(t) = pm.checkin_qr_token.clone() {
            // Paralel sorğu ehtimalı — artıq yaradılıbsa onu istifadə et
            return Ok((t, pm.arrivals.clone(), pm.partner_name.clone(), pm.partner_type.clone()));
        }
        pm.checkin_qr_token = Some(token.clone());
        if pm.partner_name.is_none() {
            pm.partner_name = name.clone();
        }
        if pm.partner_type.is_none() {
            pm.partner_type = kind.clone();
        }
        arrivals = pm.arrivals.clone();
        let snapshot = store.clone();
        save_store(state, &snapshot);
    }
    Ok((token, arrivals, name, kind))
}

/// QR kodunun SVG təsviri — 100% Rust (qrcode crate), sakit sahəli.
fn build_qr_svg(payload: &str) -> Result<String, String> {
    let code = QrCode::new(payload.as_bytes()).map_err(|e| e.to_string())?;
    let colors = code.to_colors();
    let w = code.width();
    let mut d = String::new();
    for (i, color) in colors.iter().enumerate() {
        if *color == qrcode::Color::Dark {
            let x = i % w;
            let y = i / w;
            d.push_str(&format!("M{x} {y}h1v1h-1z"));
        }
    }
    let quiet = 2;
    let dim = w + quiet * 2;
    Ok(format!(
        "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"640\" height=\"640\" viewBox=\"-{q} -{q} {dim} {dim}\" shape-rendering=\"crispEdges\">\
<rect x=\"-{q}\" y=\"-{q}\" width=\"{dim}\" height=\"{dim}\" fill=\"#ffffff\"/>\
<path d=\"{d}\" fill=\"#0f172a\"/></svg>",
        q = quiet,
        dim = dim,
        d = d
    ))
}

fn client_ip(headers: &HeaderMap) -> String {
    headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.split(',').next().unwrap_or("").trim().to_string())
        .filter(|s| !s.is_empty())
        .or_else(|| headers.get("x-real-ip").and_then(|v| v.to_str().ok()).map(|s| s.to_string()))
        .unwrap_or_else(|| "unknown".to_string())
}

fn rate_limit(state: &Arc<AppState>, key: &str, max: usize, window_secs: u64) -> bool {
    let now = now_unix();
    let mut map = state.contact_rate.lock().unwrap();
    let list = map.entry(key.to_string()).or_default();
    list.retain(|t| now.saturating_sub(*t) < window_secs);
    if list.len() >= max {
        return true;
    }
    list.push(now);
    false
}

// ---------------------------------------------------------------------------
// Fayl saxlanması
// ---------------------------------------------------------------------------

fn store_path(state: &AppState) -> PathBuf {
    state.media_dir.join("store.json")
}

fn save_store(state: &AppState, store: &Store) {
    let path = store_path(state);
    if let Ok(json) = serde_json::to_vec_pretty(store) {
        let tmp = path.with_extension("json.tmp");
        if std::fs::write(&tmp, &json).is_ok() {
            let _ = std::fs::rename(&tmp, &path);
        }
    }
}

fn ext_of(mime: &str) -> &'static str {
    match mime {
        "image/jpeg" | "image/jpg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp",
        "video/mp4" => "mp4",
        "video/webm" => "webm",
        "image/gif" => "gif",
        _ => "bin",
    }
}

fn is_image_mime(mime: &str) -> bool {
    matches!(mime, "image/jpeg" | "image/jpg" | "image/png" | "image/webp")
}

fn is_video_mime(mime: &str) -> bool {
    matches!(mime, "video/mp4" | "video/webm" | "video/quicktime")
}

async fn save_file(state: &Arc<AppState>, bytes: &[u8], mime: &str) -> Result<String, Response> {
    let file_id = Uuid::new_v4().simple().to_string();
    let ext = ext_of(mime);
    let dir = state.media_dir.join("files");
    std::fs::create_dir_all(&dir).map_err(|_| err(StatusCode::INTERNAL_SERVER_ERROR, "Media qovluğu yaradıla bilmədi."))?;
    let fname = format!("{file_id}.{ext}");
    std::fs::write(dir.join(&fname), bytes).map_err(|_| err(StatusCode::INTERNAL_SERVER_ERROR, "Fayl yazıla bilmədi."))?;
    let mut store = state.store.lock().unwrap();
    store.files.insert(file_id.clone(), FileMeta { mime: mime.to_string(), ext: ext.to_string(), size: bytes.len() as u64 });
    save_store(state, &store);
    Ok(format!("/api/media/file/{file_id}"))
}

fn delete_file_if_local(state: &AppState, src: &str) {
    if let Some(file_id) = src.strip_prefix("/api/media/file/") {
        let file_id = file_id.to_string();
        let mut store = state.store.lock().unwrap();
        if let Some(meta) = store.files.remove(&file_id) {
            let p = state.media_dir.join("files").join(format!("{file_id}.{}", meta.ext));
            let _ = std::fs::remove_file(p);
            save_store(state, &store);
        }
    }
}

// ---------------------------------------------------------------------------
// Multipart yardımçıları
// ---------------------------------------------------------------------------

struct UploadedFile {
    bytes: Vec<u8>,
    mime: String,
}

async fn read_field_file(field: &mut axum::extract::multipart::Field<'_>, max: usize, want: &str) -> Result<UploadedFile, Response> {
    let mime = field.content_type().unwrap_or("application/octet-stream").to_string();
    if !matches!(want, "image" | "video") {
        return Err(err(StatusCode::BAD_REQUEST, "Bilinməyən fayl növü."));
    }
    if want == "image" && !is_image_mime(&mime) {
        return Err(err(StatusCode::BAD_REQUEST, "Yalnız JPG, PNG və WEBP şəkillər qəbul olunur."));
    }
    if want == "video" && !is_video_mime(&mime) {
        return Err(err(StatusCode::BAD_REQUEST, "Yalnız MP4 və WEBM videoları qəbul olunur."));
    }
    let mut buf: Vec<u8> = Vec::with_capacity(64 * 1024);
    while let Some(chunk) = field.chunk().await.map_err(|_| err(StatusCode::BAD_REQUEST, "Fayl oxuna bilmədi."))? {
        buf.extend_from_slice(&chunk);
        if buf.len() > max {
            return Err(err(StatusCode::PAYLOAD_TOO_LARGE, "Fayl ölçüsü limitdən böyükdür."));
        }
    }
    Ok(UploadedFile { bytes: buf, mime })
}

async fn read_field_text(field: &mut axum::extract::multipart::Field<'_>, max: usize) -> Result<String, Response> {
    let mut buf = String::new();
    while let Some(chunk) = field.chunk().await.map_err(|_| err(StatusCode::BAD_REQUEST, "Mətn oxuna bilmədi."))? {
        buf.push_str(&String::from_utf8_lossy(&chunk));
        if buf.len() > max {
            return Err(err(StatusCode::BAD_REQUEST, "Mətn limitdən uzundur."));
        }
    }
    Ok(buf.trim().to_string())
}

// ---------------------------------------------------------------------------
// Handler-lər
// ---------------------------------------------------------------------------

async fn api_health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "ok": true, "service": "qosul-media", "version": "0.9" }))
}

// GET /api/media/pricing — vahid qiymət konfiqurasiyası (bütün UI buradan oxuyur)
// QAYDA: qiymətlər yalnız burada dəyişir; /qiymetler, /panel/abunelik,
// /muqavile, FAQ və Super Admin eyni JSON-dan istifadə edir.
// Vahid siyasət (məkanlar və tur şirkətləri üçün TAM EYNİ):
//   Standart 0 AZN + 50 qəpik | Plus 25 AZN + 40 qəpik | Pro/VIP Premium 50 AZN + 50 qəpik.
async fn api_pricing() -> Response {
    let payload = serde_json::json!({
        "currency": "AZN",
        "periodDays": 30,
        "venue": [
            {
                "code": "VENUE_STANDART",
                "name": "Standart",
                "monthlyPrice": 0,
                "perLeadQapik": 50,
                "popular": false,
                "tag": null,
                "features": [
                    "Platformada baza görünüş",
                    "Şəkil qalereyası və əlavə paylaşım yoxdur",
                    "50 qəpik / yönləndirilən müştəri"
                ]
            },
            {
                "code": "VENUE_PLUS",
                "name": "Plus",
                "monthlyPrice": 25,
                "perLeadQapik": 40,
                "popular": true,
                "tag": "Ən populyar",
                "features": [
                    "Məkan şəkilləri və qalereya",
                    "Reels videolar və geniş məkan məlumatları",
                    "40 qəpik / yönləndirilən müştəri"
                ]
            },
            {
                "code": "VENUE_PRO",
                "name": "Pro / VIP Premium",
                "monthlyPrice": 50,
                "perLeadQapik": 50,
                "popular": true,
                "tag": "VIP Premium",
                "features": [
                    "VIP önə çıxarma",
                    "Öz tədbir/elanlarını yaratma",
                    "Reels və geniş profil",
                    "50 qəpik / yönləndirilən müştəri"
                ]
            }
        ],
        "tour": [
            {
                "code": "TOUR_STANDART",
                "name": "Standart",
                "monthlyPrice": 0,
                "perLeadQapik": 50,
                "popular": false,
                "tag": null,
                "features": [
                    "Başlanğıc üçün pulsuz paket",
                    "Baza tur/elan görünüşü",
                    "50 qəpik / yönləndirilən müştəri"
                ]
            },
            {
                "code": "TOUR_PRO",
                "name": "Plus",
                "monthlyPrice": 25,
                "perLeadQapik": 40,
                "popular": true,
                "tag": "Ən populyar",
                "features": [
                    "Turlar və avtobus oturacaq xəritəsi",
                    "Reels videolar, istiqamətlər və geniş paylaşım",
                    "40 qəpik / yönləndirilən müştəri"
                ]
            },
            {
                "code": "TOUR_VIP",
                "name": "Pro / VIP Premium",
                "monthlyPrice": 50,
                "perLeadQapik": 50,
                "popular": false,
                "tag": "VIP",
                "features": [
                    "Bütün Plus imkanları",
                    "Platformada prioritet VIP görünüş",
                    "Maksimum görünürlük",
                    "50 qəpik / yönləndirilən müştəri"
                ]
            }
        ]
    });
    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, "application/json")
        .header(header::CACHE_CONTROL, "public, max-age=60")
        .body(Body::from(payload.to_string()))
        .unwrap()
}

// GET /api/media/state — vahid profil+media vəziyyəti
async fn media_state(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let tier = plan_tier(&state, &headers).await;
    let limits = limits_for(tier);
    let store = state.store.lock().unwrap();
    let pm = store.partners.get(&partner_id).cloned().unwrap_or_default();
    drop(store);
    Json(serde_json::json!({
        "profile": { "photoUrl": pm.profile_photo, "bio": pm.bio },
        "gallery": pm.gallery,
        "reels": pm.reels,
        "limits": limits,
    })).into_response()
}

// PUT /api/media/profile — bio redaktəsi
async fn update_profile(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let bio = body.get("bio").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if bio.chars().count() > 500 {
        return err(StatusCode::BAD_REQUEST, "Bio ən çox 500 simvol ola bilər.");
    }
    let mut store = state.store.lock().unwrap();
    {
        let pm = store.partners.entry(partner_id).or_default();
        pm.bio = bio.clone();
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true, "bio": bio }))).into_response()
}

// POST /api/media/profile-photo — profil fotosu yüklə
async fn upload_profile_photo(State(state): State<Arc<AppState>>, headers: HeaderMap, mut multipart: Multipart) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    while let Some(mut field) = multipart.next_field().await.unwrap_or(None) {
        if field.name() != Some("photo") {
            continue;
        }
        match read_field_file(&mut field, 4 * 1024 * 1024, "image").await {
            Ok(f) => {
                let src = match save_file(&state, &f.bytes, &f.mime).await {
                    Ok(s) => s,
                    Err(e) => return e,
                };
                let mut store = state.store.lock().unwrap();
                let src2 = src.clone();
                {
                    let pm = store.partners.entry(partner_id).or_default();
                    if let Some(old) = pm.profile_photo.replace(src2) {
                        delete_file_if_local(&state, &old);
                    }
                }
                save_store(&state, &store);
                return (StatusCode::OK, Json(serde_json::json!({ "ok": true, "photoUrl": src }))).into_response();
            }
            Err(e) => return e,
        }
    }
    err(StatusCode::BAD_REQUEST, "'photo' faylı tapılmadı.")
}

// DELETE /api/media/profile-photo
async fn delete_profile_photo(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    {
        let pm = store.partners.entry(partner_id).or_default();
        if let Some(old) = pm.profile_photo.take() {
            delete_file_if_local(&state, &old);
        }
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

// POST /api/media/gallery/import — qeydiyyat şəkillərini store-a köçür (idempotent: src-lər üzrə)
async fn import_gallery(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let urls: Vec<String> = body
        .get("urls")
        .and_then(|v| v.as_array())
        .map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect())
        .unwrap_or_default();
    if urls.is_empty() {
        return err(StatusCode::BAD_REQUEST, "Boş şəkil siyahısı.");
    }
    let mut store = state.store.lock().unwrap();
    let (added, total) = {
        let pm = store.partners.entry(partner_id).or_default();
        let existing: std::collections::HashSet<String> = pm.gallery.iter().map(|g| g.src.clone()).collect();
        let mut added = 0;
        for src in urls.into_iter().take(16) {
            if !src.starts_with("data:image/") && !src.starts_with("/") {
                continue;
            }
            if existing.contains(&src) {
                continue;
            }
            pm.gallery.push(GalleryItem {
                id: Uuid::new_v4().simple().to_string(),
                src,
                caption: String::new(),
                created_at: now_unix() as i64,
            });
            added += 1;
        }
        (added, pm.gallery.len())
    };
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true, "added": added, "total": total }))).into_response()
}

// POST /api/media/gallery — yeni şəkil (multipart photo + caption?)
async fn upload_gallery_photo(State(state): State<Arc<AppState>>, headers: HeaderMap, mut multipart: Multipart) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let tier = plan_tier(&state, &headers).await;
    let limits = limits_for(tier);
    let mut caption = String::new();
    let mut photo: Option<UploadedFile> = None;
    while let Some(mut field) = multipart.next_field().await.unwrap_or(None) {
        match field.name() {
            Some("photo") => {
                match read_field_file(&mut field, 8 * 1024 * 1024, "image").await {
                    Ok(f) => photo = Some(f),
                    Err(e) => return e,
                }
            }
            Some("caption") => {
                match read_field_text(&mut field, 300).await {
                    Ok(t) => caption = t,
                    Err(e) => return e,
                }
            }
            _ => {}
        }
    }
    let Some(f) = photo else {
        return err(StatusCode::BAD_REQUEST, "'photo' faylı tapılmadı.");
    };
    {
        let store = state.store.lock().unwrap();
        let pm = store.partners.get(&partner_id);
        if let Some(pm) = pm {
            if pm.gallery.len() >= limits.max_photos {
                return err(StatusCode::FORBIDDEN, &format!("Paket limiti: ən çox {} şəkil. Plus/Pro paketləri üçün geniş limit.", limits.max_photos));
            }
        }
    }
    let src = match save_file(&state, &f.bytes, &f.mime).await {
        Ok(s) => s,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    let (id, total) = {
        let pm = store.partners.entry(partner_id).or_default();
        let item = GalleryItem { id: Uuid::new_v4().simple().to_string(), src, caption, created_at: now_unix() as i64 };
        let id = item.id.clone();
        pm.gallery.push(item);
        (id, pm.gallery.len())
    };
    save_store(&state, &store);
    (StatusCode::CREATED, Json(serde_json::json!({ "ok": true, "id": id, "total": total }))).into_response()
}

// PATCH /api/media/gallery/reorder { ids: [] }
async fn reorder_gallery(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let ids: Vec<String> = body
        .get("ids")
        .and_then(|v| v.as_array())
        .map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect())
        .unwrap_or_default();
    {
        let store = state.store.lock().unwrap();
        if let Some(pm) = store.partners.get(&partner_id) {
            if ids.len() != pm.gallery.len() {
                return err(StatusCode::BAD_REQUEST, "Sıralama bütün şəkilləri əhatə etməlidir.");
            }
        }
    }
    let mut store = state.store.lock().unwrap();
    let pm = store.partners.entry(partner_id).or_default();
    let mut next: Vec<GalleryItem> = Vec::with_capacity(ids.len());
    for id in &ids {
        if let Some(pos) = pm.gallery.iter().position(|g| &g.id == id) {
            next.push(pm.gallery.remove(pos));
        }
    }
    if next.len() == ids.len() {
        pm.gallery = next;
        drop(pm);
        save_store(&state, &store);
        (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
    } else {
        err(StatusCode::BAD_REQUEST, "Yanlış şəkil identifikatorları.")
    }
}

// PATCH /api/media/gallery/{id} { caption }
async fn update_gallery_item(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let caption = body.get("caption").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if caption.chars().count() > 300 {
        return err(StatusCode::BAD_REQUEST, "Təsvir ən çox 300 simvol ola bilər.");
    }
    let mut store = state.store.lock().unwrap();
    let pm = store.partners.entry(partner_id).or_default();
    let found = match pm.gallery.iter_mut().find(|g| g.id == id) {
        Some(item) => {
            item.caption = caption;
            true
        }
        None => false,
    };
    drop(pm);
    if found {
        save_store(&state, &store);
        (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
    } else {
        err(StatusCode::NOT_FOUND, "Şəkil tapılmadı.")
    }
}

// DELETE /api/media/gallery/{id}
async fn delete_gallery_item(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    {
        let pm = store.partners.entry(partner_id).or_default();
        if let Some(pos) = pm.gallery.iter().position(|g| g.id == id) {
            let item = pm.gallery.remove(pos);
            delete_file_if_local(&state, &item.src);
        } else {
            return err(StatusCode::NOT_FOUND, "Şəkil tapılmadı.");
        }
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

// POST /api/media/reels/link — JSON { sourceUrl, caption?, link? }
// Link əlavə et rejimi: video faylı yox, xarici video URL-i saxlanılır.
async fn upload_reel_link(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let tier = plan_tier(&state, &headers).await;
    if !limits_for(tier).can_reels {
        return err(StatusCode::FORBIDDEN, "Reels funksiyası Plus və Pro paketlərində mövcuddur. Paketinizi yüksəltin.");
    }
    let source_url = body.get("sourceUrl").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    let caption = body.get("caption").and_then(|v| v.as_str()).unwrap_or("").trim().chars().take(300).collect::<String>();
    let link = body.get("link").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if source_url.is_empty() || !(source_url.starts_with("https://") || source_url.starts_with("http://")) {
        return err(StatusCode::BAD_REQUEST, "sourceUrl https:// və ya http:// ilə başlamalıdır.");
    }
    if source_url.len() > 600 {
        return err(StatusCode::BAD_REQUEST, "Link ən çox 600 simvol ola bilər.");
    }
    if !link.is_empty() && !link.starts_with('/') && !link.starts_with("https://") && !link.starts_with("http://") {
        return err(StatusCode::BAD_REQUEST, "Link '/...' və ya 'https://...' ilə başlamalıdır.");
    }
    let mut store = state.store.lock().unwrap();
    let (id, total) = {
        let pm = store.partners.entry(partner_id).or_default();
        let reel = Reel {
            id: Uuid::new_v4().simple().to_string(),
            // Xarici URL birbaşa video kimi saxlanılır (pleyer iframe/embed üçün istifadə olunur)
            video: source_url.clone(),
            mime: "text/uri-list".into(),
            thumbnail: None,
            caption,
            link,
            views: 0,
            created_at: now_unix() as i64,
        };
        let id = reel.id.clone();
        pm.reels.push(reel);
        (id, pm.reels.len())
    };
    save_store(&state, &store);
    (StatusCode::CREATED, Json(serde_json::json!({ "ok": true, "id": id, "total": total }))).into_response()
}

// POST /api/media/reels — multipart: video, thumbnail?, caption?, link?
async fn upload_reel(State(state): State<Arc<AppState>>, headers: HeaderMap, mut multipart: Multipart) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let tier = plan_tier(&state, &headers).await;
    let limits = limits_for(tier);
    if !limits.can_reels {
        return err(StatusCode::FORBIDDEN, "Reels funksiyası Plus və Pro paketlərində mövcuddur. Paketinizi yüksəltin.");
    }
    let mut video: Option<UploadedFile> = None;
    let mut thumb: Option<UploadedFile> = None;
    let mut caption = String::new();
    let mut link = String::new();
    while let Some(mut field) = multipart.next_field().await.unwrap_or(None) {
        match field.name() {
            Some("video") => {
                match read_field_file(&mut field, 32 * 1024 * 1024, "video").await {
                    Ok(f) => video = Some(f),
                    Err(e) => return e,
                }
            }
            Some("thumbnail") => {
                match read_field_file(&mut field, 4 * 1024 * 1024, "image").await {
                    Ok(f) => thumb = Some(f),
                    Err(e) => return e,
                }
            }
            Some("caption") => {
                match read_field_text(&mut field, 300).await {
                    Ok(t) => caption = t,
                    Err(e) => return e,
                }
            }
            Some("link") => {
                match read_field_text(&mut field, 300).await {
                    Ok(t) => link = t,
                    Err(e) => return e,
                }
            }
            _ => {}
        }
    }
    let Some(v) = video else {
        return err(StatusCode::BAD_REQUEST, "'video' faylı tapılmadı.");
    };
    if !link.is_empty() && !link.starts_with('/') && !link.starts_with("https://") && !link.starts_with("http://") {
        return err(StatusCode::BAD_REQUEST, "Link '/...' və ya 'https://...' ilə başlamalıdır.");
    }
    let video_url = match save_file(&state, &v.bytes, &v.mime).await {
        Ok(s) => s,
        Err(e) => return e,
    };
    let thumb_url = match thumb {
        Some(t) => match save_file(&state, &t.bytes, &t.mime).await {
            Ok(s) => Some(s),
            Err(e) => return e,
        },
        None => None,
    };
    let mut store = state.store.lock().unwrap();
    let (id, total) = {
        let pm = store.partners.entry(partner_id).or_default();
        let reel = Reel {
            id: Uuid::new_v4().simple().to_string(),
            video: video_url,
            mime: v.mime,
            thumbnail: thumb_url,
            caption,
            link,
            views: 0,
            created_at: now_unix() as i64,
        };
        let id = reel.id.clone();
        pm.reels.push(reel);
        (id, pm.reels.len())
    };
    save_store(&state, &store);
    (StatusCode::CREATED, Json(serde_json::json!({ "ok": true, "id": id, "total": total }))).into_response()
}

// PATCH /api/media/reels/{id} { caption, link }
async fn update_reel(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let caption = body.get("caption").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    let link = body.get("link").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if !link.is_empty() && !link.starts_with('/') && !link.starts_with("https://") && !link.starts_with("http://") {
        return err(StatusCode::BAD_REQUEST, "Link '/...' və ya 'https://...' ilə başlamalıdır.");
    }
    let mut store = state.store.lock().unwrap();
    let pm = store.partners.entry(partner_id).or_default();
    let found = match pm.reels.iter_mut().find(|r| r.id == id) {
        Some(reel) => {
            reel.caption = caption;
            reel.link = link;
            true
        }
        None => false,
    };
    drop(pm);
    if found {
        save_store(&state, &store);
        (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
    } else {
        err(StatusCode::NOT_FOUND, "Reels tapılmadı.")
    }
}

// POST /api/media/reels/{id}/thumbnail — qapaq şəklini dəyiş
async fn update_reel_thumbnail(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>, mut multipart: Multipart) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    while let Some(mut field) = multipart.next_field().await.unwrap_or(None) {
        if field.name() != Some("thumbnail") {
            continue;
        }
        match read_field_file(&mut field, 4 * 1024 * 1024, "image").await {
            Ok(f) => {
                let src = match save_file(&state, &f.bytes, &f.mime).await {
                    Ok(s) => s,
                    Err(e) => return e,
                };
                let mut store = state.store.lock().unwrap();
                let pm = store.partners.entry(partner_id).or_default();
                let found = match pm.reels.iter_mut().find(|r| r.id == id) {
                    Some(reel) => {
                        if let Some(old) = reel.thumbnail.replace(src.clone()) {
                            delete_file_if_local(&state, &old);
                        }
                        true
                    }
                    None => false,
                };
                drop(pm);
                if found {
                    save_store(&state, &store);
                    return (StatusCode::OK, Json(serde_json::json!({ "ok": true, "thumbnail": src }))).into_response();
                } else {
                    return err(StatusCode::NOT_FOUND, "Reels tapılmadı.");
                }
            }
            Err(e) => return e,
        }
    }
    err(StatusCode::BAD_REQUEST, "'thumbnail' faylı tapılmadı.")
}

// DELETE /api/media/reels/{id}
async fn delete_reel(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    {
        let pm = store.partners.entry(partner_id).or_default();
        if let Some(pos) = pm.reels.iter().position(|r| r.id == id) {
            let reel = pm.reels.remove(pos);
            delete_file_if_local(&state, &reel.video);
            if let Some(t) = reel.thumbnail {
                delete_file_if_local(&state, &t);
            }
        } else {
            return err(StatusCode::NOT_FOUND, "Reels tapılmadı.");
        }
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

// POST /api/media/reels/{id}/view — baxış sayını artır
async fn view_reel(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    let views = {
        let pm = store.partners.entry(partner_id).or_default();
        match pm.reels.iter_mut().find(|r| r.id == id) {
            Some(reel) => {
                reel.views += 1;
                reel.views
            }
            None => -1,
        }
    };
    if views < 0 {
        return err(StatusCode::NOT_FOUND, "Reels tapılmadı.");
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true, "views": views }))).into_response()
}

// GET /api/media/checkin — partnyorun sabit QR tokeni + canlı gəliş siyahısı
async fn checkin_state(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let (token, arrivals, name, kind) = match ensure_checkin(&state, &headers, &partner_id).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    let mut sorted = arrivals;
    sorted.sort_by(|a, b| b.at.cmp(&a.at));
    let deposit = {
        let store = state.store.lock().unwrap();
        store.partners.get(&partner_id).and_then(|pm| pm.deposit.clone())
    };
    Json(serde_json::json!({
        "token": token,
        "qrPayload": qr_payload(&token),
        "arrivals": sorted,
        "deposit": deposit,
        "partner": { "name": name, "type": kind },
    }))
    .into_response()
}

// GET /api/media/deposit — depozit tələbi (ictimai: vitrin kartları/modallar üçün)
async fn deposit_public(State(state): State<Arc<AppState>>, Query(q): Query<ResolveQuery>) -> Response {
    let Some(token) = q.token.filter(|t| !t.is_empty()) else {
        return err(StatusCode::BAD_REQUEST, "QR token lazımdır.");
    };
    let store = state.store.lock().unwrap();
    for pm in store.partners.values() {
        if pm.checkin_qr_token.as_deref() == Some(token.trim()) {
            return Json(serde_json::json!({
                "ok": true,
                "deposit": pm.deposit.clone(),
                "partner": { "name": pm.partner_name.clone().unwrap_or_default() },
            })).into_response();
        }
    }
    err(StatusCode::NOT_FOUND, "Bu QR kodu tanınmadı.")
}

// GET /api/media/deposit/settings — partnyorun öz depozit parametrləri
async fn deposit_settings(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let store = state.store.lock().unwrap();
    let pm = store.partners.get(&partner_id);
    Json(serde_json::json!({
        "deposit": pm.and_then(|p| p.deposit.clone()).unwrap_or(DepositSettings {
            enabled: false,
            amount: 0.0,
            per: "PERSON".into(),
            note: String::new(),
        }),
    })).into_response()
}

// PUT /api/media/deposit/settings — depozit parametrlərini yenilə
async fn deposit_update(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let enabled = body.get("enabled").and_then(|v| v.as_bool()).unwrap_or(false);
    let amount = body.get("amount").and_then(|v| v.as_f64()).unwrap_or(0.0);
    let per = body.get("per").and_then(|v| v.as_str()).unwrap_or("PERSON").to_string();
    let note = body.get("note").and_then(|v| v.as_str()).unwrap_or("").trim().chars().take(400).collect::<String>();
    if !matches!(per.as_str(), "PERSON" | "TABLE" | "FIXED") {
        return err(StatusCode::BAD_REQUEST, "per PERSON | TABLE | FIXED olmalıdır.");
    }
    if amount < 0.0 || amount > 100000.0 {
        return err(StatusCode::BAD_REQUEST, "Depozit məbləği 0–100000 AZN arasında olmalıdır.");
    }
    if enabled && amount <= 0.0 {
        return err(StatusCode::BAD_REQUEST, "Depozit aktivdirsa məbləğ 0-dan böyük olmalıdır.");
    }
    let mut store = state.store.lock().unwrap();
    {
        let pm = store.partners.entry(partner_id).or_default();
        pm.deposit = Some(DepositSettings { enabled, amount, per: per.clone(), note: note.clone() });
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true, "deposit": { "enabled": enabled, "amount": amount, "per": per, "note": note } }))).into_response()
}

// ---------------------------------------------------------------------------
// Masalar və kabinetlər — fərdi idarəetmə (Məkan & Masa, /panel/mekan)
// Hər masa/kabinetin öz statusu (Boş/Rezerv olunub/Dolu/Müvəqqəti bağlı),
// öz depozit tələbi ( açar + AZN + şərt qeydi) və plan görünüşü mövqeyi var.
// ---------------------------------------------------------------------------

fn valid_space_status(s: &str) -> bool {
    matches!(s, "FREE" | "RESERVED" | "OCCUPIED" | "CLOSED")
}

fn clamp_row_col(v: i64) -> i64 {
    v.clamp(0, 50)
}

/// Demo/nümunə plan — ilk girişdə avtomatik yaradılır (idempotent, yalnız boş partnyor üçün):
/// Əsas zal (8 masa), Terrassa (4 masa), Açıq hava (4 masa), VIP kabinetlər (2 kabinet).
fn demo_spaces() -> Vec<SpaceItem> {
    let mut items = Vec::new();
    let mut push = |kind: &str, label: String, zone: &str, row: i64, col: i64, seats: i64, status: &str, dep_en: bool, dep_am: f64, dep_note: &str| {
        items.push(SpaceItem {
            id: Uuid::new_v4().simple().to_string(),
            kind: kind.to_string(),
            label,
            zone: zone.to_string(),
            row,
            col,
            seats,
            status: status.to_string(),
            deposit_enabled: dep_en,
            deposit_amount: dep_am,
            deposit_note: dep_note.to_string(),
        });
    };
    // Əsas zal — 2x4 masa; #3 Dolu, #5 Rezerv olunub, qalanı Boş
    for i in 1..=8 {
        let row = 1 + (i - 1) / 4;
        let col = 1 + (i - 1) % 4;
        let status = if i == 3 { "OCCUPIED" } else if i == 5 { "RESERVED" } else { "FREE" };
        push("TABLE", format!("Masa #{i}"), "Əsas zal", row, col, 4, status, false, 0.0, "");
    }
    // Terrassa — 4 masa; #9 depozit tələb edir
    for i in 9..=12 {
        let status = if i == 10 { "OCCUPIED" } else { "FREE" };
        let dep = i == 9;
        push("TABLE", format!("Masa #{i}"), "Terrassa", 1, i - 8, 4, status, dep, 15.0, "Rezervasiyanı təsdiqləmək üçün ödənilir");
    }
    // Açıq hava — 4 masa, depozitsiz
    for i in 13..=16 {
        push("TABLE", format!("Masa #{i}"), "Açıq hava", 1, i - 12, 4, "FREE", false, 0.0, "");
    }
    // VIP kabinetlər — fərdi depozitlə
    push("CABINET", "VIP Kabinet #1".into(), "VIP kabinetlər", 1, 1, 10, "OCCUPIED", true, 50.0, "Önödənişsiz ləğv olunmur");
    push("CABINET", "VIP Kabinet #2".into(), "VIP kabinetlər", 1, 2, 8, "RESERVED", true, 30.0, "Tam 24 saat əvvəl ləğv edilə bilər");
    items
}

// GET /api/media/spaces — partnyorun masaları və kabinetləri (ilk girişdə demo plan yaranır)
async fn spaces_list(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    let spaces = {
        let pm = store.partners.entry(partner_id.clone()).or_default();
        if pm.spaces.is_empty() {
            pm.spaces = demo_spaces();
        }
        pm.spaces.clone()
    };
    save_store(&state, &store);
    Json(serde_json::json!({ "spaces": spaces })).into_response()
}

fn parse_space_body(body: &serde_json::Value) -> Result<SpaceItem, Response> {
    let kind = body.get("kind").and_then(|v| v.as_str()).unwrap_or("TABLE").to_string();
    if !matches!(kind.as_str(), "TABLE" | "CABINET") {
        return Err(err(StatusCode::BAD_REQUEST, "kind TABLE və ya CABINET olmalıdır."));
    }
    let label = body.get("label").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if label.chars().count() < 2 || label.chars().count() > 80 {
        return Err(err(StatusCode::BAD_REQUEST, "Ad 2–80 simvol olmalıdır (məs. 'Masa #4', 'VIP Kabinet #1')."));
    }
    let zone = body.get("zone").and_then(|v| v.as_str()).unwrap_or("Əsas zal").trim().chars().take(60).collect::<String>();
    if zone.is_empty() {
        return Err(err(StatusCode::BAD_REQUEST, "Zona boş ola bilməz."));
    }
    let status = body.get("status").and_then(|v| v.as_str()).unwrap_or("FREE").to_string();
    if !valid_space_status(&status) {
        return Err(err(StatusCode::BAD_REQUEST, "Status FREE | RESERVED | OCCUPIED | CLOSED olmalıdır."));
    }
    let row = clamp_row_col(body.get("row").and_then(|v| v.as_i64()).unwrap_or(1));
    let col = clamp_row_col(body.get("col").and_then(|v| v.as_i64()).unwrap_or(1));
    let seats = body.get("seats").and_then(|v| v.as_i64()).unwrap_or(if kind == "CABINET" { 8 } else { 4 }).clamp(1, 200);
    let deposit_enabled = body.get("depositEnabled").and_then(|v| v.as_bool()).unwrap_or(false);
    let deposit_amount = body.get("depositAmount").and_then(|v| v.as_f64()).unwrap_or(0.0);
    if deposit_amount < 0.0 || deposit_amount > 100000.0 {
        return Err(err(StatusCode::BAD_REQUEST, "Depozit məbləği 0–100000 AZN arasında olmalıdır."));
    }
    if deposit_enabled && deposit_amount <= 0.0 {
        return Err(err(StatusCode::BAD_REQUEST, "Depozit aktivdirsə məbləğ 0-dan böyük olmalıdır."));
    }
    let deposit_note = body.get("depositNote").and_then(|v| v.as_str()).unwrap_or("").trim().chars().take(200).collect::<String>();
    Ok(SpaceItem {
        id: String::new(),
        kind,
        label,
        zone,
        row,
        col,
        seats,
        status,
        deposit_enabled,
        deposit_amount,
        deposit_note,
    })
}

// POST /api/media/spaces — yeni masa/kabinet
async fn spaces_create(State(state): State<Arc<AppState>>, headers: HeaderMap, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut space = match parse_space_body(&body) {
        Ok(s) => s,
        Err(e) => return e,
    };
    space.id = Uuid::new_v4().simple().to_string();
    let created_id = space.id.clone();
    let mut store = state.store.lock().unwrap();
    let total = {
        let pm = store.partners.entry(partner_id).or_default();
        if pm.spaces.len() >= 200 {
            return err(StatusCode::FORBIDDEN, "Ən çox 200 masa/kabinet əlavə edilə bilər.");
        }
        pm.spaces.push(space);
        pm.spaces.len()
    };
    save_store(&state, &store);
    (StatusCode::CREATED, Json(serde_json::json!({ "ok": true, "id": created_id, "total": total }))).into_response()
}

// PATCH /api/media/spaces/{id} — redaktə (label, zona, mövqe, status, depozit)
async fn spaces_update(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>, Json(body): Json<serde_json::Value>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let next = match parse_space_body(&body) {
        Ok(s) => s,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    let pm = store.partners.entry(partner_id).or_default();
    let found = match pm.spaces.iter_mut().find(|s| s.id == id) {
        Some(space) => {
            *space = SpaceItem { id: id.clone(), ..next };
            true
        }
        None => false,
    };
    drop(pm);
    if found {
        save_store(&state, &store);
        (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
    } else {
        err(StatusCode::NOT_FOUND, "Masa/kabinet tapılmadı.")
    }
}

// DELETE /api/media/spaces/{id}
async fn spaces_delete(State(state): State<Arc<AppState>>, headers: HeaderMap, Path(id): Path<String>) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let mut store = state.store.lock().unwrap();
    {
        let pm = store.partners.entry(partner_id).or_default();
        if let Some(pos) = pm.spaces.iter().position(|s| s.id == id) {
            pm.spaces.remove(pos);
        } else {
            return err(StatusCode::NOT_FOUND, "Masa/kabinet tapılmadı.");
        }
    }
    save_store(&state, &store);
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

// GET /api/media/public/profile?partnerId=...&type=VENUE|TOUR — ictimai tam profil
// səhifəsi üçün (profil fotosu, bio, qalereya, Reels, masalar/kabinetlər, depozit).
// type=VENUE göndərildikdə və partnyorun planı boş olduqda nümunə masa/kabinet
// planı avtomatik yaranır — demo tam işlək olsun (idempotent, yalnız boş partnyor üçün).
// Fayllar (/api/media/file/{id}) ictimaidir; burada yalnız metadata açıqlanır.
async fn public_profile(State(state): State<Arc<AppState>>, Query(q): Query<PartnerQuery>) -> Response {
    let Some(partner_id) = q.partner_id.filter(|p| !p.is_empty()) else {
        return err(StatusCode::BAD_REQUEST, "partnerId lazımdır.");
    };
    let want_venue_demo = matches!(q.kind.as_deref(), Some("VENUE"));

    // Məkan üçün: plan boşdursa nümunə masalar/kabinetlər yaradılır (bir dəfə)
    if want_venue_demo {
        let mut store = state.store.lock().unwrap();
        {
            let pm = store.partners.entry(partner_id.clone()).or_default();
            if pm.spaces.is_empty() {
                pm.spaces = demo_spaces();
            }
        }
        save_store(&state, &store);
    }

    let store = state.store.lock().unwrap();
    let Some(pm) = store.partners.get(&partner_id) else {
        return Json(serde_json::json!({
            "ok": true,
            "profile": { "photoUrl": null, "bio": "" },
            "gallery": [],
            "reels": [],
            "spaces": [],
            "deposit": null,
        })).into_response();
    };
    Json(serde_json::json!({
        "ok": true,
        "profile": { "photoUrl": pm.profile_photo, "bio": pm.bio },
        "gallery": pm.gallery,
        "reels": pm.reels,
        "spaces": pm.spaces,
        "deposit": pm.deposit,
    })).into_response()
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PartnerQuery {
    partner_id: Option<String>,
    // İstəyə bağlı: VENUE göndərildikdə boş plan üçün nümunə yaradılır
    #[serde(default, alias = "type")]
    kind: Option<String>,
}

// GET /api/media/checkin/qr.svg — Rust tərəfində yaradılan QR SVG (partnyor girişi ilə)
async fn checkin_qr_svg(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    let partner_id = match auth_partner(&headers, &state.secret) {
        Ok(p) => p,
        Err(e) => return e,
    };
    let (token, ..) = match ensure_checkin(&state, &headers, &partner_id).await {
        Ok(v) => v,
        Err(e) => return e,
    };
    let payload = qr_payload(&token);
    match build_qr_svg(&payload) {
        Ok(svg) => Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, "image/svg+xml; charset=utf-8")
            .header(header::CACHE_CONTROL, "no-store")
            .body(Body::from(svg))
            .unwrap(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, &format!("QR yaradıla bilmədi: {e}")),
    }
}

#[derive(Deserialize)]
struct ResolveQuery {
    token: Option<String>,
}

// GET /api/media/checkin/resolve?token=... — ictimai səhifə üçün partnyor adı
async fn checkin_resolve(State(state): State<Arc<AppState>>, Query(q): Query<ResolveQuery>) -> Response {
    let Some(token) = q.token.filter(|t| !t.is_empty()) else {
        return err(StatusCode::BAD_REQUEST, "QR token lazımdır.");
    };
    let store = state.store.lock().unwrap();
    for pm in store.partners.values() {
        if pm.checkin_qr_token.as_deref() == Some(token.trim()) {
            return Json(serde_json::json!({
                "ok": true,
                "partner": {
                    "name": pm.partner_name.clone().unwrap_or_else(|| "Qoshul partnyoru".to_string()),
                    "type": pm.partner_type.clone().unwrap_or_else(|| "VENUE".to_string()),
                }
            }))
            .into_response();
        }
    }
    err(StatusCode::NOT_FOUND, "Bu QR kodu tanınmadı.")
}

#[derive(Deserialize)]
struct ConfirmBody {
    token: String,
    name: String,
    #[serde(default)]
    phone: Option<String>,
}

// POST /api/media/checkin/confirm — müştəri QR-i oxuyub gəlişi təsdiqləyir (ictimai)
async fn checkin_confirm(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<ConfirmBody>,
) -> Response {
    let ip = client_ip(&headers);
    if rate_limit(&state, &format!("checkin:{ip}"), 30, 600) {
        return err(StatusCode::TOO_MANY_REQUESTS, "Çox sayda təsdiq cəhdi — bir azdan yenidən cəhd edin.");
    }
    let token = body.token.trim().to_string();
    let name = body.name.trim().to_string();
    if token.len() < 16 || token.len() > 64 || !token.chars().all(|c| c.is_ascii_hexdigit()) {
        return err(StatusCode::BAD_REQUEST, "QR token yanlışdır.");
    }
    if name.chars().count() < 2 || name.chars().count() > 80 {
        return err(StatusCode::BAD_REQUEST, "Ad və soyad 2–80 simvol olmalıdır.");
    }
    let phone = body
        .phone
        .as_deref()
        .map(str::trim)
        .filter(|p| !p.is_empty())
        .map(|p| p.chars().take(24).collect::<String>());

    let now = now_unix() as i64;
    let mut store = state.store.lock().unwrap();
    let mut found: Option<(String, usize, bool)> = None;
    for (pid, pm) in store.partners.iter_mut() {
        if pm.checkin_qr_token.as_deref() == Some(token.as_str()) {
            // Eyni müştəri 60 saniyə ərzində iki dəfə yazılmasın
            if let Some(last) = pm.arrivals.iter().rev().find(|a| a.name.eq_ignore_ascii_case(&name)) {
                if now - last.at < 60 {
                    found = Some((pid.clone(), pm.arrivals.len(), true));
                    break;
                }
            }
            pm.arrivals.push(Arrival {
                id: Uuid::new_v4().simple().to_string(),
                name: name.clone(),
                phone: phone.clone(),
                at: now,
            });
            if pm.arrivals.len() > 500 {
                let drop = pm.arrivals.len() - 500;
                pm.arrivals.drain(0..drop);
            }
            found = Some((pid.clone(), pm.arrivals.len(), false));
            break;
        }
    }
    let Some((pid, total, already)) = found else {
        return err(StatusCode::NOT_FOUND, "Bu QR kodu tanınmadı.");
    };
    save_store(&state, &store);
    Json(serde_json::json!({
        "ok": true,
        "already": already,
        "total": total,
        "partnerId": pid,
    }))
    .into_response()
}

#[derive(Deserialize)]
struct ContactBody {
    name: String,
    email: String,
    #[serde(default)]
    company: Option<String>,
    subject: String,
    message: String,
}

// POST /api/media/contact — /faq səhifəsinin əlaqə forması (100% Rust store)
async fn contact_create(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<ContactBody>,
) -> Response {
    let ip = client_ip(&headers);
    if rate_limit(&state, &format!("contact:{ip}"), 5, 600) {
        return err(StatusCode::TOO_MANY_REQUESTS, "Çox sayda müraciət göndərildi — 10 dəqiqədən sonra yenidən cəhd edin.");
    }
    let name = body.name.trim().to_string();
    let email = body.email.trim().to_string();
    let subject = body.subject.trim().to_string();
    let message = body.message.trim().to_string();
    let company = body.company.as_deref().map(str::trim).filter(|s| !s.is_empty()).map(|s| s.chars().take(160).collect::<String>());
    if name.chars().count() < 2 || name.chars().count() > 120 {
        return err(StatusCode::BAD_REQUEST, "Ad, soyad 2–120 simvol olmalıdır.");
    }
    if !email.contains('@') || email.len() > 160 {
        return err(StatusCode::BAD_REQUEST, "Düzgün e-poçt ünvanı daxil edin.");
    }
    if subject.chars().count() < 2 || subject.chars().count() > 160 {
        return err(StatusCode::BAD_REQUEST, "Mövzu 2–160 simvol olmalıdır.");
    }
    if message.chars().count() < 10 || message.chars().count() > 2000 {
        return err(StatusCode::BAD_REQUEST, "Mesaj 10–2000 simvol olmalıdır.");
    }

    let mut store = state.store.lock().unwrap();
    store.contacts.push(ContactMessage {
        id: Uuid::new_v4().simple().to_string(),
        name,
        email,
        company,
        subject,
        message,
        at: now_unix() as i64,
    });
    let total = store.contacts.len();
    save_store(&state, &store);
    (StatusCode::CREATED, Json(serde_json::json!({ "ok": true, "total": total }))).into_response()
}

// GET /api/media/file/{fileId} — faylı təqdim et (ictimai, uuid-lər tapılmaz; Range dəstəyi)
async fn serve_file(State(state): State<Arc<AppState>>, Path(file_id): Path<String>, headers: HeaderMap) -> Response {
    let meta = {
        let store = state.store.lock().unwrap();
        store.files.get(&file_id).cloned()
    };
    let Some(meta) = meta else {
        return err(StatusCode::NOT_FOUND, "Fayl tapılmadı.");
    };
    let path = state.media_dir.join("files").join(format!("{file_id}.{}", meta.ext));
    let Ok(data) = tokio::fs::read(&path).await else {
        return err(StatusCode::NOT_FOUND, "Fayl oxuna bilmədi.");
    };
    let bytes: Bytes = data.into();
    let total = bytes.len() as u64;

    // Range: "bytes=start-end"
    if let Some(range) = headers.get(header::RANGE).and_then(|v| v.to_str().ok()) {
        let range = range.trim().strip_prefix("bytes=").unwrap_or("");
        let parts: Vec<&str> = range.split('-').collect();
        if let (Some(start_s), end_s) = (parts.first(), parts.get(1)) {
            let start: u64 = start_s.parse().unwrap_or(0);
            let end = end_s.and_then(|e| e.parse::<u64>().ok()).unwrap_or(total.saturating_sub(1)).min(total.saturating_sub(1));
            if start <= end && start < total {
                let slice = bytes.slice((start as usize)..=(end as usize));
                return Response::builder()
                    .status(StatusCode::PARTIAL_CONTENT)
                    .header(header::CONTENT_TYPE, &meta.mime)
                    .header(header::ACCEPT_RANGES, "bytes")
                    .header(header::CONTENT_RANGE, format!("bytes {start}-{end}/{total}"))
                    .header(header::CONTENT_LENGTH, slice.len())
                    .header(header::CACHE_CONTROL, "public, max-age=3600")
                    .body(Body::from(slice))
                    .unwrap();
            }
        }
    }

    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, &meta.mime)
        .header(header::ACCEPT_RANGES, "bytes")
        .header(header::CONTENT_LENGTH, total)
        .header(header::CACHE_CONTROL, "public, max-age=3600")
        .body(Body::from(bytes))
        .unwrap()
}

// ---------------------------------------------------------------------------
// main — servisi başlat
// ---------------------------------------------------------------------------

#[tokio::main]
async fn main() {
    let port: u16 = std::env::var("MEDIA_PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(4000);
    let app_port: u16 = std::env::var("QOSUL_APP_PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(3000);
    let media_dir = PathBuf::from(std::env::var("QOSUL_MEDIA_DIR").unwrap_or_else(|_| "./media-data".to_string()));
    std::fs::create_dir_all(media_dir.join("files")).expect("media qovluğu yaradıla bilmədi");

    let secret = std::env::var("AUTH_SECRET").unwrap_or_else(|_| "dev-secret-change-me".to_string()).into_bytes();

    // store.json-u yüklə
    let store: Store = std::fs::read(media_dir.join("store.json"))
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default();

    let state = Arc::new(AppState {
        media_dir,
        store: Mutex::new(store),
        secret,
        app_port,
        plan_cache: Mutex::new(HashMap::new()),
        contact_rate: Mutex::new(HashMap::new()),
    });

    let app = Router::new()
        .route("/api/media/health", get(api_health))
        .route("/api/media/pricing", get(api_pricing))
        .route("/api/media/state", get(media_state))
        .route("/api/media/profile", put(update_profile))
        .route("/api/media/profile-photo", post(upload_profile_photo).delete(delete_profile_photo))
        .route("/api/media/gallery", post(upload_gallery_photo))
        .route("/api/media/gallery/import", post(import_gallery))
        .route("/api/media/gallery/reorder", patch(reorder_gallery))
        .route("/api/media/gallery/{id}", patch(update_gallery_item).delete(delete_gallery_item))
        .route("/api/media/reels", post(upload_reel))
        .route("/api/media/reels/link", post(upload_reel_link))
        .route("/api/media/reels/{id}", patch(update_reel).delete(delete_reel))
        .route("/api/media/reels/{id}/thumbnail", post(update_reel_thumbnail))
        .route("/api/media/reels/{id}/view", post(view_reel))
        // Check-in QR lövhəsi (sabit, unikal token; müştəri tərəfindən təsdiq)
        .route("/api/media/checkin", get(checkin_state))
        .route("/api/media/checkin/qr.svg", get(checkin_qr_svg))
        .route("/api/media/checkin/resolve", get(checkin_resolve))
        // Depozit tələbi (tur partnyorları üçün — /panel/turlar)
        .route("/api/media/deposit", get(deposit_public))
        .route("/api/media/deposit/settings", get(deposit_settings).put(deposit_update))
        // Masalar və kabinetlər — fərdi idarəetmə (Məkan & Masa, /panel/mekan)
        .route("/api/media/spaces", get(spaces_list).post(spaces_create))
        .route("/api/media/spaces/{id}", patch(spaces_update).delete(spaces_delete))
        // İctimai tam profil (/mekan/[id], /tur/[id] səhifələri üçün)
        .route("/api/media/public/profile", get(public_profile))
        .route("/api/media/checkin/confirm", post(checkin_confirm))
        // /faq altındakı əlaqə forması — 100% Rust store
        .route("/api/media/contact", post(contact_create))
        .route("/api/media/file/{fileId}", get(serve_file))
        .layer(DefaultBodyLimit::max(36 * 1024 * 1024))
        .with_state(state);

    let addr = std::net::SocketAddr::from(([127, 0, 0, 1], port));
    println!("qosul-media (Rust) — {addr} ünvanında dinləyir");
    let listener = tokio::net::TcpListener::bind(addr).await.expect("port bağlana bilmədi");
    axum::serve(listener, app).await.expect("server xətası");
}
