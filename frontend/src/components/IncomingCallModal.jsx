import { useCall } from '../context/CallContext';

const IncomingCallModal = () => {
  const { callState, remoteUser, callType, answerCall, rejectCall } = useCall();

  if (callState !== 'incoming' || !remoteUser) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="glass rounded-3xl p-8 max-w-sm w-full mx-4 text-center animate-float">
        {/* Ripple effect */}
        <div className="relative w-32 h-32 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-neon-cyan/20 animate-ping"></div>
          <div className="absolute inset-2 rounded-full bg-neon-cyan/20 animate-ping animation-delay-200"></div>
          <div className="absolute inset-4 rounded-full bg-neon-cyan/20 animate-ping animation-delay-400"></div>
          
          {remoteUser.avatar ? (
            <img
              src={remoteUser.avatar}
              alt={remoteUser.displayName}
              className="relative w-32 h-32 rounded-full object-cover border-4 border-neon-cyan"
            />
          ) : (
            <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-4xl font-bold border-4 border-neon-cyan">
              {remoteUser.displayName?.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <h2 className="text-2xl font-bold mb-2">{remoteUser.displayName}</h2>
        <p className="text-gray-400 mb-8">
          Incoming {callType} call...
        </p>

        {/* Phone icon animation */}
        <div className="mb-8">
          <svg
            className="w-12 h-12 mx-auto text-neon-cyan calling-icon"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
            />
          </svg>
        </div>

        {/* Action buttons */}
        <div className="flex gap-4 justify-center">
          <button
            onClick={rejectCall}
            className="w-16 h-16 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center hover:scale-110 transition-transform shadow-lg shadow-red-500/30"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <button
            onClick={answerCall}
            className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center hover:scale-110 transition-transform shadow-lg shadow-green-500/30"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default IncomingCallModal;

