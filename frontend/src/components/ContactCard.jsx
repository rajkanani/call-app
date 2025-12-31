import { useCall } from '../context/CallContext';

const ContactCard = ({ contact }) => {
  const { initiateCall } = useCall();
  const user = contact.contactUser;

  const handleVideoCall = () => {
    initiateCall(user, 'video');
  };

  const handleAudioCall = () => {
    initiateCall(user, 'audio');
  };

  return (
    <div className="glass rounded-2xl p-4 hover:border-neon-cyan/30 transition-all duration-300 group">
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className="relative">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.displayName}
              className="w-14 h-14 rounded-full object-cover"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-xl font-bold">
              {user.displayName?.charAt(0).toUpperCase()}
            </div>
          )}
          
          {/* Online indicator */}
          <div
            className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-[#0a0f1a] ${
              user.isOnline ? 'bg-neon-green' : 'bg-gray-500'
            }`}
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">
            {contact.nickname || user.displayName}
          </h3>
          <p className="text-sm text-gray-400 truncate">{user.email}</p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleAudioCall}
            className="p-3 rounded-xl bg-white/5 hover:bg-neon-cyan/20 transition-colors"
            title="Audio Call"
          >
            <svg className="w-5 h-5 text-neon-cyan" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
          </button>

          <button
            onClick={handleVideoCall}
            className="p-3 rounded-xl bg-white/5 hover:bg-neon-purple/20 transition-colors"
            title="Video Call"
          >
            <svg className="w-5 h-5 text-neon-purple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Favorite badge */}
      {contact.isFavorite && (
        <div className="absolute top-2 right-2">
          <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </div>
      )}
    </div>
  );
};

export default ContactCard;

