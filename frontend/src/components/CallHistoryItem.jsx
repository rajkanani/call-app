const formatDuration = (seconds) => {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const formatTime = (date) => {
  const d = new Date(date);
  const now = new Date();
  const diff = now - d;
  
  if (diff < 86400000) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diff < 604800000) {
    return d.toLocaleDateString([], { weekday: 'short' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const CallHistoryItem = ({ call }) => {
  const otherUser = call.otherUser;
  const isOutgoing = call.direction === 'outgoing';
  const isMissed = call.status === 'missed' || call.status === 'rejected';

  const getStatusIcon = () => {
    if (isMissed) {
      return (
        <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      );
    }
    
    if (isOutgoing) {
      return (
        <svg className="w-4 h-4 text-neon-cyan" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      );
    }

    return (
      <svg className="w-4 h-4 text-neon-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    );
  };

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition-colors">
      {/* Avatar */}
      <div className="relative">
        {otherUser?.avatar ? (
          <img
            src={otherUser.avatar}
            alt={otherUser.displayName}
            className="w-12 h-12 rounded-full object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-ocean-500 to-ocean-700 flex items-center justify-center text-lg font-bold">
            {otherUser?.displayName?.charAt(0).toUpperCase() || '?'}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className={`font-medium truncate ${isMissed ? 'text-red-400' : ''}`}>
            {otherUser?.displayName || 'Unknown'}
          </h4>
          {getStatusIcon()}
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          {call.callType === 'video' ? (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
          )}
          <span>{isOutgoing ? 'Outgoing' : 'Incoming'}</span>
          {call.duration > 0 && <span>• {formatDuration(call.duration)}</span>}
        </div>
      </div>

      {/* Time */}
      <div className="text-sm text-gray-500">
        {formatTime(call.createdAt)}
      </div>
    </div>
  );
};

export default CallHistoryItem;

