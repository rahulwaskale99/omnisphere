export function cartridgeWorker(bytes: ArrayBuffer) {
  if (bytes.byteLength > 4194304 || new DataView(bytes).getUint32(0) !== 0x0061736d)
    throw Error('Invalid WebAssembly file');
  return new Worker('./modules/worker.js');
}
