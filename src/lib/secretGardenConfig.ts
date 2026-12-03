import { getUserDisplayName, SHOSHO_USER_ID, YUYU_USER_ID } from "@/lib/coupleUsers";

export const secretGardenConfig = {
  dedication: `For ${getUserDisplayName(SHOSHO_USER_ID)}.`,
  message: "Some flowers never fade.",
  signature: `Love, ${getUserDisplayName(YUYU_USER_ID)} ♡`,
  soundtrack: "Be More by Stephen Sanchez",
  storagePath: "couples/yushef/secretGarden/audio/be-more.mp3",
  maxAudioBytes: 20 * 1024 * 1024
};
