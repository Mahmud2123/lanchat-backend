export interface SignalPayload {
  targetUserId: string;
  signal: {
    type: 'offer' | 'answer' | 'ice-candidate';
    sdp?: string;
    candidate?: RTCIceCandidateInit;
  };
}
