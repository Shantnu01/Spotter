import { apiClient } from './apiClient'

export interface WorkoutWebRTCConnection {
  close: () => void
}

function waitForIceGathering(peer: RTCPeerConnection, timeoutMs = 2500): Promise<void> {
  if (peer.iceGatheringState === 'complete') {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      peer.removeEventListener('icegatheringstatechange', onChange)
      resolve()
    }, timeoutMs)

    function onChange() {
      if (peer.iceGatheringState === 'complete') {
        window.clearTimeout(timer)
        peer.removeEventListener('icegatheringstatechange', onChange)
        resolve()
      }
    }

    peer.addEventListener('icegatheringstatechange', onChange)
  })
}

/**
 * Establishes a WebRTC peer connection against the FastAPI aiortc backend
 * (`POST /workouts/{id}/webrtc/offer`) and surfaces the annotated video stream.
 */
export async function connectWorkoutWebRTC(
  workoutId: string,
  localStream: MediaStream,
  onRemoteStream: (stream: MediaStream) => void,
  onStateChange?: (state: RTCPeerConnectionState) => void,
): Promise<WorkoutWebRTCConnection> {
  const peer = new RTCPeerConnection({ iceServers: [] })

  peer.ontrack = (event) => {
    const [stream] = event.streams
    if (stream) {
      onRemoteStream(stream)
    } else if (event.track) {
      onRemoteStream(new MediaStream([event.track]))
    }
  }

  peer.onconnectionstatechange = () => {
    onStateChange?.(peer.connectionState)
  }

  for (const track of localStream.getVideoTracks()) {
    peer.addTrack(track, localStream)
  }

  const offer = await peer.createOffer()
  await peer.setLocalDescription(offer)
  await waitForIceGathering(peer)

  const localSdp = peer.localDescription?.sdp
  if (!localSdp) {
    peer.close()
    throw new Error('Failed to generate WebRTC SDP offer')
  }

  const answer = await apiClient.sendWebRTCOffer(workoutId, {
    sdp: localSdp,
    type: 'offer',
  })

  await peer.setRemoteDescription(
    new RTCSessionDescription({
      sdp: answer.sdp,
      type: answer.type as RTCSdpType,
    }),
  )

  return {
    close: () => {
      try {
        peer.getSenders().forEach((sender) => {
          try {
            peer.removeTrack(sender)
          } catch {
            // Ignore sender teardown errors
          }
        })
        peer.close()
      } catch {
        // Ignore close errors
      }
    },
  }
}
