import { Buffer } from 'buffer';

import createAgoraRtcEngine, { IRtcEngineEx, RdtStreamType } from '../';

import AgoraRtcNg from '../specs';

import { handleEvent } from '../internal/IrisApiEngine';

jest.mock('react-native/Libraries/TurboModule/TurboModuleRegistry', () => ({
  getEnforcing: () => {},
}));
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter', () => {
  return {
    default: function () {
      return { addListener: () => {} };
    },
  };
});
jest.mock('react-native/Libraries/StyleSheet/StyleSheet', () => ({
  create: () => {},
}));
jest.mock('../specs', () => ({
  showRPSystemBroadcastPickerView: () => {},
  callApi: jest.fn(() => JSON.stringify({ result: 0 })),
}));

// CSD-81104: RDT / media control data is binary. It must not go through the
// JSON (0x00 truncates it, invalid UTF-8 crashes iris), but through buffers.
const payload = new Uint8Array([
  0xa5, 0x00, 0x80, 0xff, 0xc3, 0x28, 0x00, 0x7f,
]);
const payloadBase64 = Buffer.from(payload).toString('base64');

const callApi = AgoraRtcNg.callApi as jest.Mock;
const createEngineEx = () => createAgoraRtcEngine() as IRtcEngineEx;

beforeEach(() => {
  callApi.mockClear();
});

function lastCall() {
  const { funcName, params, buffers } = callApi.mock.calls[0][0];
  return { funcName, params: JSON.parse(params), buffers };
}

test('sendRdtMessage passes data in buffers', () => {
  const engine = createAgoraRtcEngine();
  engine.sendRdtMessage(
    123,
    RdtStreamType.RdtStreamData,
    payload,
    payload.length
  );
  const { funcName, params, buffers } = lastCall();
  expect(funcName).toBe('RtcEngine_sendRdtMessage_ea5e5d7');
  expect(params.data).toBeUndefined();
  expect(params.length).toBe(payload.length);
  expect(buffers).toEqual([payloadBase64]);
});

test('sendMediaControlMessage passes data in buffers', () => {
  const engine = createAgoraRtcEngine();
  engine.sendMediaControlMessage(123, payload, payload.length);
  const { funcName, params, buffers } = lastCall();
  expect(funcName).toBe('RtcEngine_sendMediaControlMessage_77edd82');
  expect(params.data).toBeUndefined();
  expect(buffers).toEqual([payloadBase64]);
});

test('sendRdtMessageEx passes data in buffers', () => {
  const engine = createEngineEx();
  engine.sendRdtMessageEx(
    123,
    RdtStreamType.RdtStreamData,
    payload,
    payload.length,
    { channelId: 'ch', localUid: 1 }
  );
  const { funcName, params, buffers } = lastCall();
  expect(funcName).toBe('RtcEngineEx_sendRdtMessageEx_3a2998e');
  expect(params.data).toBeUndefined();
  expect(buffers).toEqual([payloadBase64]);
});

test('sendMediaControlMessageEx passes data in buffers', () => {
  const engine = createEngineEx();
  engine.sendMediaControlMessageEx(123, payload, payload.length, {
    channelId: 'ch',
    localUid: 1,
  });
  const { funcName, params, buffers } = lastCall();
  expect(funcName).toBe('RtcEngineEx_sendMediaControlMessageEx_907822a');
  expect(params.data).toBeUndefined();
  expect(buffers).toEqual([payloadBase64]);
});

// RtcEngineEx_* calls used to skip the buffer switch, so sendStreamMessageEx
// never passed its data either.
test('sendStreamMessageEx passes data in buffers', () => {
  const engine = createEngineEx();
  engine.sendStreamMessageEx(1, payload, payload.length, {
    channelId: 'ch',
    localUid: 1,
  });
  const { funcName, params, buffers } = lastCall();
  expect(funcName).toBe('RtcEngineEx_sendStreamMessageEx_0c34857');
  expect(params.data).toBeUndefined();
  expect(buffers).toEqual([payloadBase64]);
});

test('onRdtMessage receives data from buffers', () => {
  const engine = createAgoraRtcEngine();
  const callback = jest.fn();
  engine.addListener('onRdtMessage', callback);
  handleEvent({
    event: 'RtcEngineEventHandler_onRdtMessage_1f6f532',
    data: JSON.stringify({
      connection: { channelId: 'ch', localUid: 1 },
      userId: 123,
      type: RdtStreamType.RdtStreamData,
      data: 140000000000,
      length: payload.length,
    }),
    buffers: [payloadBase64],
  });
  engine.removeListener('onRdtMessage', callback);
  expect(callback).toBeCalledTimes(1);
  const [, userId, type, data, length] = callback.mock.calls[0];
  expect(userId).toBe(123);
  expect(type).toBe(RdtStreamType.RdtStreamData);
  expect(Array.from(data)).toEqual(Array.from(payload));
  expect(length).toBe(payload.length);
});

test('onMediaControlMessage receives data from buffers', () => {
  const engine = createAgoraRtcEngine();
  const callback = jest.fn();
  engine.addListener('onMediaControlMessage', callback);
  handleEvent({
    event: 'RtcEngineEventHandler_onMediaControlMessage_0d4eb96',
    data: JSON.stringify({
      connection: { channelId: 'ch', localUid: 1 },
      userId: 123,
      data: 140000000000,
      length: payload.length,
    }),
    buffers: [payloadBase64],
  });
  engine.removeListener('onMediaControlMessage', callback);
  expect(callback).toBeCalledTimes(1);
  const [, userId, data, length] = callback.mock.calls[0];
  expect(userId).toBe(123);
  expect(Array.from(data)).toEqual(Array.from(payload));
  expect(length).toBe(payload.length);
});
