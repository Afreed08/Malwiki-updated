type VoidFn = () => void;

let showLoaderImpl: VoidFn | null = null;
let hideLoaderImpl: VoidFn | null = null;
let startBgImpl: VoidFn | null = null;
let stopBgImpl: VoidFn | null = null;

export function registerLoaderControls(impl: {
  show: VoidFn;
  hide: VoidFn;
  startBg: VoidFn;
  stopBg: VoidFn;
}) {
  showLoaderImpl = impl.show;
  hideLoaderImpl = impl.hide;
  startBgImpl = impl.startBg;
  stopBgImpl = impl.stopBg;
}

export function showLoader() {
  showLoaderImpl?.();
}

export function hideLoader() {
  hideLoaderImpl?.();
}

export function startBackgroundAnimations() {
  startBgImpl?.();
}

export function stopBackgroundAnimations() {
  stopBgImpl?.();
}


