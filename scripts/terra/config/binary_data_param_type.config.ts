// The `data` of RDT and media control messages is a binary payload, not a C
// string. Generate it as `Uint8Array` (like onStreamMessage / sendStreamMessage),
// so the bytes go through iris buffers instead of being serialized as a JSON
// string (0x00 truncates it, invalid UTF-8 aborts iris). See CSD-81104.
import { SimpleTypeKind } from '@agoraio-extensions/cxx-parser';

const uint8Pointer = {
  name: 'uint8_t',
  source: 'const uint8_t*',
  kind: SimpleTypeKind.pointer_t,
  is_const: true,
  is_builtin_type: false,
};

module.exports = {
  'agora::rtc::IRtcEngineEventHandler.onRdtMessage.data@type': uint8Pointer,
  'agora::rtc::IRtcEngineEventHandlerEx.onRdtMessage.data@type': uint8Pointer,
  'agora::rtc::IRtcEngineEventHandler.onMediaControlMessage.data@type':
    uint8Pointer,
  'agora::rtc::IRtcEngineEventHandlerEx.onMediaControlMessage.data@type':
    uint8Pointer,
  'agora::rtc::IRtcEngine.sendRdtMessage.data@type': uint8Pointer,
  'agora::rtc::IRtcEngine.sendMediaControlMessage.data@type': uint8Pointer,
  'agora::rtc::IRtcEngineEx.sendRdtMessageEx.data@type': uint8Pointer,
  'agora::rtc::IRtcEngineEx.sendMediaControlMessageEx.data@type': uint8Pointer,
};
