// Public external edition stub for 02 film module. Selected via esbuild alias ('al-hands-film').
// Contains no video URLs, no poster data and no loader strings so public bundles never reference restricted interview-audio media.
export function setupHandsFilmScreen() {}
export function handsFilmState() {
  return {available:false, playing:false, sound:false, ready:false, mode:'public-disabled'}
}
export function setHandsFilmAction() {
  return false
}
export function setHandsFilmFrameCallback() {}
