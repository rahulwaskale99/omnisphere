# Schooling cartridge

From the repository root, install the Rust WebAssembly target and build the self-contained module.

```sh
rustup target add wasm32-unknown-unknown
cargo build --manifest-path wasm-sdk/rust-boids-example/Cargo.toml --release --target wasm32-unknown-unknown
```

Open Dev tools in OmniSphere. Select **Rust boids** or choose `wasm-sdk/rust-boids-example/target/wasm32-unknown-unknown/release/omni_boids.wasm`.

The host calls init() once, tick(dtSeconds: f64, oxygenPercent: f64) at 5 Hz and getTelemetry() returning an f64 movement multiplier. The sample uses separation, alignment and cohesion on a circular track with 24 agents. The returned mean speed drives the active model. The simpler surge.wat interface accepts tick(seconds, temperatureC, oxygenPercent) returning an f64. No host imports. Use only trusted files. The worker times out stalled calls and clamps the multiplier between 0.25 and 2.
