import React from 'react';
import { ChatMessage, MessageSender } from '../types';
import { UserIcon, BotIcon } from './Icons';
import PulsatingLoader from './PulsatingLoader';

interface ChatBubbleProps {
  message: ChatMessage;
  isTyping?: boolean;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, isTyping = false }) => {
  const isUser = message.sender === MessageSender.User;

  return (
    <div className={`flex items-start gap-3 my-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0 flex items-center justify-center">
          <BotIcon className="w-5 h-5 text-blue-400" />
        </div>
      )}
      <div
        className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-3 rounded-2xl flex items-center ${
          isUser
            ? 'bg-blue-600 text-white rounded-br-none'
            : 'bg-gray-700 text-gray-200 rounded-bl-none'
        } ${isTyping ? 'min-h-[40px]' : ''}`}
      >
        {isTyping ? <PulsatingLoader /> : <p className="text-sm">{message.text}</p>}
      </div>
       {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0 flex items-center justify-center">
          <UserIcon className="w-5 h-5 text-gray-400" />
        </div>
      )}
    </div>
  );
};

export default ChatBubble;
