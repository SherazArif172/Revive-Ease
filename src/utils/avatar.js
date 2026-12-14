import fallbackAvatar from "../assets/avatars/fallback-avatar.svg";

// Fallback profile photo (Figma style). Used when a user has no photo, or when the
// backend's placeholder path (public/uploads/default_img.png) doesn't exist.
export const FALLBACK_AVATAR = fallbackAvatar;

const isMissing = (path) =>
  !path ||
  path === "undefined" ||
  path === "null" ||
  /default_img\.png$/i.test(String(path));

// Full URL for a stored profile_img path, or the fallback avatar.
export function resolveAvatar(baseUrl, profileImgPath) {
  if (isMissing(profileImgPath)) return FALLBACK_AVATAR;
  const p = String(profileImgPath);
  if (/^(https?:|data:|blob:)/.test(p)) return p;
  return `${baseUrl || ""}${p}`;
}

// onError handler for <img>: swap a broken photo for the fallback (once).
export const onAvatarError = (e) => {
  const img = e?.currentTarget || e?.target;
  if (img && img.dataset.fallback !== "1") {
    img.dataset.fallback = "1";
    img.src = FALLBACK_AVATAR;
  }
};

export function getUserAvatarUrl({ baseUrl, profileImgPath }) {
  return resolveAvatar(baseUrl, profileImgPath);
}
