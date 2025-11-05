import React from 'react';
import { AvatarState } from '../types';
import LottieAvatar from './LottieAvatar';

interface AvatarProps {
  state: AvatarState;
}

const Avatar: React.FC<AvatarProps> = ({ state }) => {
  const getAvatarTransformClass = () => {
    switch (state) {
      case AvatarState.Speaking:
        return 'animate-pulse-strong';
      case AvatarState.Listening:
        return 'animate-pulse-gentle';
      case AvatarState.Thinking:
        return 'animate-spin-slow';
      case AvatarState.Idle:
      default:
        return 'animate-breathe';
    }
  };

  return (
    <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center">
      {/* Glow effect for speaking state */}
      <div
        className={`absolute w-full h-full rounded-full transition-opacity duration-500 ${
          state === AvatarState.Speaking ? 'animate-glow opacity-100' : 'opacity-0'
        }`}
      />
      {/* Lottie animation with transformations */}
      <div className={`absolute w-full h-full transition-transform duration-300 ${getAvatarTransformClass()}`}>
         <LottieAvatar state={state} />
      </div>
      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 4s linear infinite;
        }

        @keyframes breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.015); }
        }
        .animate-breathe {
          animation: breathe 5s ease-in-out infinite;
        }

        @keyframes pulse-gentle {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.03);
          }
        }
        .animate-pulse-gentle {
          animation: pulse-gentle 2.5s ease-in-out infinite;
        }

        @keyframes pulse-strong {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.06);
          }
        }
        .animate-pulse-strong {
          animation: pulse-strong 1.2s ease-in-out infinite;
        }

        @keyframes glow {
          0%, 100% {
            box-shadow: 0 0 25px rgba(59, 130, 246, 0.4), 0 0 40px rgba(59, 130, 246, 0.2);
          }
          50% {
            box-shadow: 0 0 50px rgba(59, 130, 246, 0.8), 0 0 75px rgba(59, 130, 246, 0.6);
          }
        }
        .animate-glow {
          animation: glow 1.2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default Avatar;
