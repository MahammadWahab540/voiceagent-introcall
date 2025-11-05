
export enum MessageSender {
  User = 'user',
  Maya = 'maya',
}

export interface ChatMessage {
  sender: MessageSender;
  text: string;
}

export enum OnboardingStage {
  GREETING = 'Greeting',
  PROGRAM_VALUE = 'Program Value',
  PAYMENT = 'Payment Structure',
  NBFC = 'NBFC Details',
  RCA = 'Co-Applicant',
  KYC = 'KYC Process',
}

export interface Stage {
  name: OnboardingStage;
  id: number;
}

export enum AvatarState {
    Idle = 'idle',
    Listening = 'listening',
    Thinking = 'thinking',
    Speaking = 'speaking'
}

export enum SessionStatus {
    Disconnected = 'disconnected',
    Connecting = 'connecting',
    Connected = 'connected',
    Error = 'error',
}
