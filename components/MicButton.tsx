
import React from 'react';
import { SessionStatus } from '../types';
import { MicrophoneIcon, StopIcon } from './Icons';

interface MicButtonProps {
  status: SessionStatus;
  onStart: () => void;
  onStop: () => void;
}

const MicButton: React.FC<MicButtonProps> = ({ status, onStart, onStop }) => {
  const isRecording = status === SessionStatus.Connected || status === SessionStatus.Connecting;

  const handleClick = () => {
    if (isRecording) {
      onStop();
    } else {
      onStart();
    }
  };

  const buttonClass = isRecording
    ? 'bg-red-600 hover:bg-red-700'
    : 'bg-blue-600 hover:bg-blue-700';
  
  const text = isRecording ? 'Stop Session' : 'Start Onboarding';

  return (
    <button
      onClick={handleClick}
      disabled={status === SessionStatus.Connecting}
      className={`relative flex items-center justify-center w-20 h-20 rounded-full shadow-lg transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-opacity-50 ${buttonClass} ${isRecording ? 'focus:ring-red-500' : 'focus:ring-blue-500'} disabled:opacity-50 disabled:cursor-wait`}
    >
      <span className="sr-only">{text}</span>
      {isRecording ? <StopIcon className="w-8 h-8 text-white" /> : <MicrophoneIcon className="w-8 h-8 text-white" />}
    </button>
  );
};

export default MicButton;
