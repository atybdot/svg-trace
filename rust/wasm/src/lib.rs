//! wasm-bindgen surface for the browser.
//!
//! `wasm-bindgen-rayon` turns the engine's Rayon iterators into a real thread
//! pool. The JS side calls `initThreadPool` once, then `vectorizeJson` for
//! each job.

use wasm_bindgen::prelude::*;

use vector_core::config::VectorizeConfig;
use vector_core::{suggest_palette_candidates_bytes, vectorize_bytes};

pub use wasm_bindgen_rayon::init_thread_pool;

/// Vectorize an encoded image and return the serialized `VectorizeResult`.
#[wasm_bindgen]
pub fn vectorize_json(image: &[u8], config_json: &str) -> Result<String, JsValue> {
    let config: VectorizeConfig = serde_json::from_str(config_json)
        .map_err(|error| JsValue::from_str(&format!("invalid config: {error}")))?;

    let result = vectorize_bytes(image, &config)
        .map_err(|error| JsValue::from_str(&error.to_string()))?;

    serde_json::to_string(&result)
        .map_err(|error| JsValue::from_str(&format!("serialize failed: {error}")))
}

/// Suggest quantized color palettes for an encoded image.
#[wasm_bindgen]
pub fn suggest_palettes_json(image: &[u8], counts_json: &str) -> Result<String, JsValue> {
    let counts: Vec<usize> = if counts_json.trim().is_empty() {
        vec![4, 8, 12]
    } else {
        serde_json::from_str(counts_json)
            .map_err(|error| JsValue::from_str(&format!("invalid counts: {error}")))?
    };

    let palettes = suggest_palette_candidates_bytes(image, &counts)
        .map_err(|error| JsValue::from_str(&error.to_string()))?;

    serde_json::to_string(&palettes)
        .map_err(|error| JsValue::from_str(&format!("serialize failed: {error}")))
}

/// Number of threads in the Rayon pool. Useful for the readout in the UI.
#[wasm_bindgen]
pub fn thread_count() -> u32 {
    rayon::current_num_threads() as u32
}
