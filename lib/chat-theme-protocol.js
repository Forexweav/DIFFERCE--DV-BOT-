'use strict';

const baileys = require('@whiskeysockets/baileys');
const protobuf = require('protobufjs/minimal');

const PATCH_MARK = Symbol.for('difasi.chatThemeProtocol.installed');
const WALLPAPER_MEDIA_TYPE = 'chat-wallpaper-image';
const WALLPAPER_UPLOAD_PATH = '/mms/chat-wallpaper-image';
const WALLPAPER_HKDF_LABEL = 'Chat Wallpaper';
const CHAT_THEME_SETTING_TYPE = 34;
const CHAT_THEME_SETTING_FIELD = 30;

function encodeCustomImage(image) {
  const writer = protobuf.Writer.create();
  if (image.directPath != null) writer.uint32(10).string(image.directPath);
  if (image.mediaKey != null) writer.uint32(18).bytes(image.mediaKey);
  if (image.fileEncSha256 != null) writer.uint32(26).bytes(image.fileEncSha256);
  if (image.fileSha256 != null) writer.uint32(34).bytes(image.fileSha256);
  if (image.dimLevel != null) writer.uint32(45).float(image.dimLevel);
  return writer.finish();
}

function decodeCustomImage(bytes) {
  const reader = protobuf.Reader.create(bytes);
  const image = {};
  while (reader.pos < reader.len) {
    const tag = reader.uint32();
    const field = tag >>> 3;
    const wire = tag & 7;
    if (field === 1 && wire === 2) image.directPath = reader.string();
    else if (field === 2 && wire === 2) image.mediaKey = reader.bytes();
    else if (field === 3 && wire === 2) image.fileEncSha256 = reader.bytes();
    else if (field === 4 && wire === 2) image.fileSha256 = reader.bytes();
    else if (field === 5 && wire === 5) image.dimLevel = reader.float();
    else reader.skipType(wire);
  }
  return image;
}

function encodeChatThemeSetting(setting) {
  const writer = protobuf.Writer.create();
  if (setting.settingTimestampMs != null) writer.uint32(8).int64(setting.settingTimestampMs);
  if (setting.clearTheme != null) writer.uint32(16).bool(setting.clearTheme);
  if (setting.colorSchemeId != null) writer.uint32(26).string(setting.colorSchemeId);
  if (setting.customImage) writer.uint32(106).bytes(encodeCustomImage(setting.customImage));
  if (setting.defaultWallpaper) {
    const nested = protobuf.Writer.create();
    if (setting.defaultWallpaper.isDoodleEnabled != null) nested.uint32(8).bool(setting.defaultWallpaper.isDoodleEnabled);
    writer.uint32(82).bytes(nested.finish());
  }
  return writer.finish();
}

function decodeChatThemeSetting(bytes) {
  const reader = protobuf.Reader.create(bytes);
  const setting = {};
  while (reader.pos < reader.len) {
    const tag = reader.uint32();
    const field = tag >>> 3;
    const wire = tag & 7;
    if (field === 1 && wire === 0) setting.settingTimestampMs = reader.int64();
    else if (field === 2 && wire === 0) setting.clearTheme = reader.bool();
    else if (field === 3 && wire === 2) setting.colorSchemeId = reader.string();
    else if (field === 13 && wire === 2) setting.customImage = decodeCustomImage(reader.bytes());
    else if (field === 10 && wire === 2) {
      const nested = protobuf.Reader.create(reader.bytes());
      setting.defaultWallpaper = {};
      while (nested.pos < nested.len) {
        const nestedTag = nested.uint32();
        if ((nestedTag >>> 3) === 1 && (nestedTag & 7) === 0) setting.defaultWallpaper.isDoodleEnabled = nested.bool();
        else nested.skipType(nestedTag & 7);
      }
    } else reader.skipType(wire);
  }
  return setting;
}

function findLengthDelimitedField(bytes, wantedField) {
  const reader = protobuf.Reader.create(bytes);
  while (reader.pos < reader.len) {
    const tag = reader.uint32();
    const field = tag >>> 3;
    const wire = tag & 7;
    if (wire === 2) {
      const value = reader.bytes();
      if (field === wantedField) return value;
    } else {
      reader.skipType(wire);
    }
  }
  return null;
}

function installChatThemeProtocol() {
  const { proto, MEDIA_PATH_MAP, MEDIA_HKDF_KEY_MAPPING } = baileys;
  const ProtocolMessage = proto && proto.Message && proto.Message.ProtocolMessage;
  if (!ProtocolMessage || !ProtocolMessage.Type) throw new Error('Baileys ProtocolMessage exports are unavailable.');

  MEDIA_PATH_MAP[WALLPAPER_MEDIA_TYPE] = WALLPAPER_UPLOAD_PATH;
  MEDIA_HKDF_KEY_MAPPING[WALLPAPER_MEDIA_TYPE] = WALLPAPER_HKDF_LABEL;

  if (ProtocolMessage[PATCH_MARK]) return { native: false, patched: true };

  const probe = ProtocolMessage.decode(
    ProtocolMessage.encode({
      type: CHAT_THEME_SETTING_TYPE,
      chatThemeSetting: { settingTimestampMs: 1234 }
    }).finish()
  );
  if (probe.chatThemeSetting && Number(probe.chatThemeSetting.settingTimestampMs) === 1234) {
    ProtocolMessage[PATCH_MARK] = 'native';
    return { native: true, patched: false };
  }

  const originalEncode = ProtocolMessage.encode;
  const originalDecode = ProtocolMessage.decode;
  ProtocolMessage.encode = function encodeWithChatTheme(message, writer) {
    const encoded = originalEncode.call(this, message, writer);
    if (message && message.chatThemeSetting) {
      encoded.uint32((CHAT_THEME_SETTING_FIELD << 3) | 2).bytes(encodeChatThemeSetting(message.chatThemeSetting));
    }
    return encoded;
  };
  ProtocolMessage.decode = function decodeWithChatTheme(reader, length) {
    const source = reader instanceof protobuf.Reader ? reader : protobuf.Reader.create(reader);
    const start = source.pos;
    const end = length === undefined ? source.len : start + length;
    const bytes = source.buf.subarray(start, end);
    const settingBytes = findLengthDelimitedField(bytes, CHAT_THEME_SETTING_FIELD);
    const decoded = originalDecode.call(this, reader, length);
    if (settingBytes) decoded.chatThemeSetting = decodeChatThemeSetting(settingBytes);
    return decoded;
  };

  const type = ProtocolMessage.Type;
  if (type.CHAT_THEME_SETTING == null) {
    type.CHAT_THEME_SETTING = CHAT_THEME_SETTING_TYPE;
    type[CHAT_THEME_SETTING_TYPE] = 'CHAT_THEME_SETTING';
  }
  ProtocolMessage[PATCH_MARK] = 'patched';
  return { native: false, patched: true };
}

async function setGroupWallpaper(sock, jid, imageBuffer, options = {}) {
  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw new TypeError('A non-empty image buffer is required.');
  }
  if (!sock || typeof sock.waUploadToServer !== 'function' || typeof sock.relayMessage !== 'function') {
    throw new TypeError('The active Baileys socket does not expose the required upload and relay methods.');
  }

  installChatThemeProtocol();
  const { encryptedStream, generateMessageIDV2, proto } = baileys;
  const encrypted = await encryptedStream(imageBuffer, WALLPAPER_MEDIA_TYPE, { logger: sock.logger });
  let directPath;
  try {
    const uploaded = await sock.waUploadToServer(encrypted.encFilePath, {
      mediaType: WALLPAPER_MEDIA_TYPE,
      fileEncSha256B64: encrypted.fileEncSha256.toString('base64'),
      timeoutMs: options.mediaUploadTimeoutMs
    });
    directPath = uploaded && uploaded.directPath;
  } finally {
    const fs = require('fs/promises');
    await fs.unlink(encrypted.encFilePath).catch(() => {});
  }
  if (!directPath) throw new Error('WhatsApp did not return a wallpaper upload path.');

  const messageId = generateMessageIDV2(sock.user && sock.user.id);
  const message = {
    protocolMessage: {
      type: proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING,
      chatThemeSetting: {
        settingTimestampMs: Date.now(),
        customImage: {
          directPath,
          mediaKey: encrypted.mediaKey,
          fileEncSha256: encrypted.fileEncSha256,
          fileSha256: encrypted.fileSha256,
          dimLevel: options.dimLevel == null ? 0 : options.dimLevel
        }
      }
    }
  };
  await sock.relayMessage(jid, message, {
    messageId,
    additionalAttributes: { type: 'media', mediatype: 'chat_theme', 'decrypt-fail': 'hide' }
  });
  return { messageId, directPath };
}

module.exports = { installChatThemeProtocol, setGroupWallpaper };
