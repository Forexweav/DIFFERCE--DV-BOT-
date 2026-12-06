'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const baileys = require('@whiskeysockets/baileys');
const protobuf = require('protobufjs/minimal');
const { installChatThemeProtocol } = require('../lib/chat-theme-protocol');

test('chat theme protocol preserves custom image fields through Baileys protobuf encoding', () => {
  installChatThemeProtocol();
  const ProtocolMessage = baileys.proto.Message.ProtocolMessage;
  const source = {
    type: ProtocolMessage.Type.CHAT_THEME_SETTING,
    chatThemeSetting: {
      settingTimestampMs: 1765000000000,
      customImage: {
        directPath: '/mms/chat-wallpaper-image/example',
        mediaKey: Buffer.alloc(32, 7),
        fileEncSha256: Buffer.alloc(32, 8),
        fileSha256: Buffer.alloc(32, 9),
        dimLevel: 0.2
      }
    }
  };

  const encoded = ProtocolMessage.encode(source).finish();
  // Independently inspect the wire tags against WAProto: ProtocolMessage.chatThemeSetting = 30,
  // ChatThemeSetting.customImage = 13. A round-trip alone could hide matching encoder/decoder mistakes.
  const outerReader = protobuf.Reader.create(encoded);
  let settingBytes;
  while (outerReader.pos < outerReader.len) {
    const tag = outerReader.uint32();
    if ((tag >>> 3) === 30 && (tag & 7) === 2) settingBytes = outerReader.bytes();
    else outerReader.skipType(tag & 7);
  }
  assert.ok(settingBytes, 'ProtocolMessage field 30 must contain ChatThemeSetting');

  const settingReader = protobuf.Reader.create(settingBytes);
  let customImageBytes;
  while (settingReader.pos < settingReader.len) {
    const tag = settingReader.uint32();
    if ((tag >>> 3) === 13 && (tag & 7) === 2) customImageBytes = settingReader.bytes();
    else settingReader.skipType(tag & 7);
  }
  assert.ok(customImageBytes, 'ChatThemeSetting oneof field 13 must contain customImage');

  const decoded = ProtocolMessage.decode(encoded);
  const setting = decoded.chatThemeSetting;

  assert.equal(Number(decoded.type), 34);
  assert.equal(Number(setting.settingTimestampMs), source.chatThemeSetting.settingTimestampMs);
  assert.equal(setting.customImage.directPath, source.chatThemeSetting.customImage.directPath);
  assert.deepEqual(Buffer.from(setting.customImage.mediaKey), source.chatThemeSetting.customImage.mediaKey);
  assert.deepEqual(Buffer.from(setting.customImage.fileEncSha256), source.chatThemeSetting.customImage.fileEncSha256);
  assert.deepEqual(Buffer.from(setting.customImage.fileSha256), source.chatThemeSetting.customImage.fileSha256);
  assert.ok(Math.abs(setting.customImage.dimLevel - 0.2) < 0.00001);
});

test('chat wallpaper upload media mappings match WhatsApp media protocol', () => {
  installChatThemeProtocol();
  assert.equal(baileys.MEDIA_PATH_MAP['chat-wallpaper-image'], '/mms/chat-wallpaper-image');
  assert.equal(baileys.MEDIA_HKDF_KEY_MAPPING['chat-wallpaper-image'], 'Chat Wallpaper');
});
