import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import { iceAPI } from '../services/api';

const CallContext = createContext(null);

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};

export const CallProvider = ({ children }) => {
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [callState, setCallState] = useState('idle'); // idle, calling, incoming, connecting, connected
  const [callId, setCallId] = useState(null);
  const [remoteUser, setRemoteUser] = useState(null);
  const [callType, setCallType] = useState('video');
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const peerConnection = useRef(null);
  const callTimer = useRef(null);
  const iceCandidatesQueue = useRef([]);
  const pendingOffer = useRef(null); // Store offer until user answers

  // Get ICE servers configuration
  const getIceServers = useCallback(async () => {
    try {
      const response = await iceAPI.getServers();
      return response.data.iceServers;
    } catch (error) {
      console.error('Failed to get ICE servers:', error);
      // Fallback to public STUN
      return [{ urls: 'stun:stun.l.google.com:19302' }];
    }
  }, []);

  // Initialize media stream
  const initializeMedia = useCallback(async (video = true) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: 1280, height: 720 } : false,
        audio: true
      });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Failed to get media:', error);
      throw error;
    }
  }, []);

  // Create peer connection
  const createPeerConnection = useCallback(async () => {
    const iceServers = await getIceServers();
    
    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (event) => {
      if (event.candidate && socket && remoteUser && callId) {
        socket.emit('call:ice-candidate', {
          callId,
          targetUserId: remoteUser.id,
          candidate: event.candidate
        });
        console.log('ICE candidate sent');
      } else if (!event.candidate) {
        console.log('ICE gathering complete');
      }
    };

    pc.ontrack = (event) => {
      console.log('✅ Remote track received:', event.track.kind);
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
        console.log('Remote stream set');
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState);
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        setCallState('connected');
        startCallTimer();
        console.log('✅ WebRTC connection established!');
      } else if (pc.iceConnectionState === 'failed') {
        console.error('❌ ICE connection failed');
        // Try to restart ICE
        if (pc.restartIce) {
          pc.restartIce();
        }
      } else if (pc.iceConnectionState === 'disconnected') {
        console.warn('⚠️ ICE connection disconnected');
      }
    };

    peerConnection.current = pc;
    return pc;
  }, [socket, callId, remoteUser, getIceServers]);

  // Start call timer
  const startCallTimer = useCallback(() => {
    if (callTimer.current) clearInterval(callTimer.current);
    setCallDuration(0);
    callTimer.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  }, []);

  // Initiate a call
  const initiateCall = useCallback(async (targetUser, type = 'video') => {
    if (!socket || !connected) return;

    try {
      setCallType(type);
      setRemoteUser(targetUser);
      setCallState('calling');

      const stream = await initializeMedia(type === 'video');
      const pc = await createPeerConnection();

      // Add local tracks
      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });

      // Create and send offer
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: type === 'video'
      });
      await pc.setLocalDescription(offer);
      console.log('Local description (offer) created');

      socket.emit('call:initiate', {
        targetUserId: targetUser.id,
        callType: type
      });

      socket.once('call:initiated', ({ callId: newCallId }) => {
        setCallId(newCallId);
        console.log('Call initiated, sending offer:', newCallId);
        socket.emit('call:offer', {
          callId: newCallId,
          targetUserId: targetUser.id,
          offer: pc.localDescription
        });
      });

      navigate('/call');
    } catch (error) {
      console.error('Failed to initiate call:', error);
      // Cleanup on error
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        setLocalStream(null);
      }
      if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
      }
      setCallState('idle');
      setRemoteUser(null);
      navigate('/dashboard');
    }
  }, [socket, connected, initializeMedia, createPeerConnection, navigate, localStream]);

  // Process offer and create answer
  const processOffer = useCallback(async (offerData) => {
    if (!socket || !offerData) return;

    try {
      // Initialize media if not already done
      if (!localStream) {
        await initializeMedia(offerData.callType === 'video');
      }

      // Create peer connection if not exists
      if (!peerConnection.current) {
        const pc = await createPeerConnection();
        
        // Add local tracks
        if (localStream) {
          localStream.getTracks().forEach(track => {
            pc.addTrack(track, localStream);
          });
        }
      }

      const pc = peerConnection.current;
      
      // Set remote description (the offer)
      await pc.setRemoteDescription(new RTCSessionDescription(offerData.offer));
      console.log('Remote description (offer) set');

      // Create and set local description (the answer)
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log('Local description (answer) created');

      // Send answer back to caller
      socket.emit('call:answer', {
        callId: offerData.callId,
        targetUserId: offerData.caller.id,
        answer: pc.localDescription
      });
      console.log('Answer sent to caller');

      // Process any queued ICE candidates
      for (const candidate of iceCandidatesQueue.current) {
        try {
          await pc.addIceCandidate(candidate);
        } catch (err) {
          console.warn('Failed to add queued ICE candidate:', err);
        }
      }
      iceCandidatesQueue.current = [];
      pendingOffer.current = null;
    } catch (error) {
      console.error('Error processing offer:', error);
      if (socket && offerData.callId) {
        socket.emit('call:reject', { callId: offerData.callId, reason: 'error' });
      }
    }
  }, [socket, localStream, initializeMedia, createPeerConnection]);

  // Cleanup resources
  const cleanup = useCallback(() => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    if (callTimer.current) {
      clearInterval(callTimer.current);
      callTimer.current = null;
    }

    setRemoteStream(null);
    setCallState('idle');
    setCallId(null);
    setRemoteUser(null);
    setCallDuration(0);
    setIsMuted(false);
    setIsVideoOff(false);
    iceCandidatesQueue.current = [];
    pendingOffer.current = null;
  }, [localStream]);

  // Reject incoming call
  const rejectCall = useCallback(() => {
    if (socket && callId) {
      socket.emit('call:reject', { callId, reason: 'declined' });
    }
    cleanup();
  }, [socket, callId, cleanup]);

  // Answer incoming call
  const answerCall = useCallback(async () => {
    if (!socket || callState !== 'incoming') return;

    try {
      setCallState('connecting');
      navigate('/call');

      // Process pending offer if exists, otherwise wait a bit for it
      if (pendingOffer.current) {
        await processOffer(pendingOffer.current);
      } else {
        console.log('Waiting for offer to arrive...');
        // Wait up to 2 seconds for offer to arrive
        for (let i = 0; i < 20; i++) {
          await new Promise(resolve => setTimeout(resolve, 100));
          if (pendingOffer.current) {
            await processOffer(pendingOffer.current);
            break;
          }
        }
        if (!pendingOffer.current) {
          console.error('Offer did not arrive in time');
          rejectCall();
        }
      }
    } catch (error) {
      console.error('Failed to answer call:', error);
      rejectCall();
    }
  }, [socket, callState, navigate, rejectCall, processOffer]);

  // End call
  const endCall = useCallback(() => {
    if (socket && callId && remoteUser) {
      socket.emit('call:end', {
        callId,
        targetUserId: remoteUser.id
      });
    }
    cleanup();
    navigate('/dashboard');
  }, [socket, callId, remoteUser, navigate, cleanup]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  }, [localStream]);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  }, [localStream]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // Incoming call
    socket.on('call:incoming', async (data) => {
      if (callState !== 'idle') {
        socket.emit('call:reject', { callId: data.callId, reason: 'busy' });
        return;
      }

      setCallId(data.callId);
      setRemoteUser(data.caller);
      setCallType(data.callType);
      setCallState('incoming');
    });

    // Receive offer
    socket.on('call:offer', async (data) => {
      console.log('Received offer:', data.callId);
      
      // Store the offer for when user clicks answer
      pendingOffer.current = data;
      
      // If user already clicked answer (state is connecting), process the offer immediately
      if (callState === 'connecting') {
        await processOffer(data);
      }
      // Otherwise, wait for user to click answer button
    });

    // Receive answer
    socket.on('call:answer', async (data) => {
      console.log('Received answer:', data.callId);
      
      if (peerConnection.current) {
        try {
          await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.answer));
          console.log('Remote description (answer) set');
          
          // Process any queued ICE candidates
          for (const candidate of iceCandidatesQueue.current) {
            try {
              await peerConnection.current.addIceCandidate(candidate);
            } catch (err) {
              console.warn('Failed to add queued ICE candidate:', err);
            }
          }
          iceCandidatesQueue.current = [];
        } catch (error) {
          console.error('Error setting remote description:', error);
        }
      } else {
        console.error('Peer connection not found when receiving answer');
      }
    });

    // Receive ICE candidate
    socket.on('call:ice-candidate', async (data) => {
      if (!data.candidate) {
        console.log('ICE gathering complete');
        return;
      }

      try {
        const candidate = new RTCIceCandidate(data.candidate);
        
        if (peerConnection.current) {
          // Try to add immediately if remote description is set
          if (peerConnection.current.remoteDescription) {
            await peerConnection.current.addIceCandidate(candidate);
            console.log('ICE candidate added');
          } else {
            // Queue it if remote description not ready yet
            iceCandidatesQueue.current.push(candidate);
            console.log('ICE candidate queued (waiting for remote description)');
          }
        } else {
          console.warn('Peer connection not found, queueing ICE candidate');
          iceCandidatesQueue.current.push(candidate);
        }
      } catch (error) {
        console.error('Error adding ICE candidate:', error);
      }
    });

    // Call rejected
    socket.on('call:rejected', (data) => {
      console.log('Call rejected:', data.reason);
      cleanup();
      navigate('/dashboard');
    });

    // Call ended
    socket.on('call:ended', (data) => {
      console.log('Call ended by remote:', data);
      cleanup();
      navigate('/dashboard');
    });

    // Call error
    socket.on('call:error', (data) => {
      console.error('Call error:', data);
      cleanup();
    });

    return () => {
      socket.off('call:incoming');
      socket.off('call:offer');
      socket.off('call:answer');
      socket.off('call:ice-candidate');
      socket.off('call:rejected');
      socket.off('call:ended');
      socket.off('call:error');
    };
  }, [socket, callState, createPeerConnection, cleanup, navigate, processOffer]);

  const value = {
    callState,
    callId,
    remoteUser,
    callType,
    localStream,
    remoteStream,
    callDuration,
    isMuted,
    isVideoOff,
    initiateCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo
  };

  return (
    <CallContext.Provider value={value}>
      {children}
    </CallContext.Provider>
  );
};

