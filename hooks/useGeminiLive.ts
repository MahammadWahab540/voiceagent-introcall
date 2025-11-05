
import { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAI_Blob } from '@google/genai';
import { SessionStatus } from '../types';
import { SYSTEM_INSTRUCTION } from '../constants';

// Audio Encoding & Decoding Utilities
// NOTE: Implemented here to be self-contained within the hook.
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}

function createBlob(data: Float32Array): GenAI_Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] < 0 ? data[i] * 32768 : data[i] * 32767;
    }
    return {
        data: encode(new Uint8Array(int16.buffer)),
        mimeType: 'audio/pcm;rate=16000',
    };
}


interface UseGeminiLiveProps {
    onTurnComplete: (userInput: string, mayaResponse: string) => void;
    studentName: string;
}

export const useGeminiLive = ({ onTurnComplete, studentName }: UseGeminiLiveProps) => {
    const [status, setStatus] = useState<SessionStatus>(SessionStatus.Disconnected);
    const [userTranscript, setUserTranscript] = useState('');
    const [mayaTranscript, setMayaTranscript] = useState('');
    const [isSpeaking, setIsSpeaking] = useState(false);

    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    
    const userTranscriptRef = useRef('');
    const mayaTranscriptRef = useRef('');
    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const statusRef = useRef(status);
    const isStoppingRef = useRef(false);

    const onTurnCompleteRef = useRef(onTurnComplete);
    useEffect(() => {
        onTurnCompleteRef.current = onTurnComplete;
    }, [onTurnComplete]);

    useEffect(() => {
        statusRef.current = status;
    }, [status]);

    const stopSession = useCallback(() => {
        if (statusRef.current === SessionStatus.Disconnected || isStoppingRef.current) {
            return;
        }
        isStoppingRef.current = true;

        sessionPromiseRef.current?.then(session => session.close()).catch(console.error);
        sessionPromiseRef.current = null;

        mediaStreamSourceRef.current?.disconnect();
        scriptProcessorRef.current?.disconnect();
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close().catch(console.error);
        }

        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        
        audioSourcesRef.current.forEach(source => {
            try {
                source.stop();
            } catch (e) {
                // Ignore errors from stopping already stopped sources
            }
        });
        audioSourcesRef.current.clear();
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close().catch(console.error);
        }
        
        setStatus(SessionStatus.Disconnected);
        setIsSpeaking(false);
        setUserTranscript('');
        setMayaTranscript('');
        isStoppingRef.current = false;
    }, []);

    const startSession = useCallback(async () => {
        if (statusRef.current !== SessionStatus.Disconnected) return;

        if (!process.env.API_KEY) {
            console.error('API_KEY is not set. Please ensure the API_KEY environment variable is configured.');
            setStatus(SessionStatus.Error);
            alert('Configuration Error: The API Key is missing. Please configure the environment variables for the application.');
            return;
        }

        setStatus(SessionStatus.Connecting);
        setUserTranscript('');
        setMayaTranscript('');
        userTranscriptRef.current = '';
        mayaTranscriptRef.current = '';

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

            const personalizedSystemInstruction = `The student's name is ${studentName}. Greet them by name in your first message. ${SYSTEM_INSTRUCTION}`;

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                    },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: personalizedSystemInstruction,
                },
                callbacks: {
                    onopen: () => {
                        setStatus(SessionStatus.Connected);
                        const source = inputAudioContextRef.current!.createMediaStreamSource(mediaStreamRef.current!);
                        mediaStreamSourceRef.current = source;
                        
                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            userTranscriptRef.current += message.serverContent.inputTranscription.text;
                            setUserTranscript(userTranscriptRef.current);
                        }
                        if (message.serverContent?.outputTranscription) {
                            mayaTranscriptRef.current += message.serverContent.outputTranscription.text;
                            setMayaTranscript(mayaTranscriptRef.current);
                        }

                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio) {
                            setIsSpeaking(true);
                            const audioContext = outputAudioContextRef.current!;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioContext.currentTime);

                            const audioBuffer = await decodeAudioData(decode(base64Audio), audioContext, 24000, 1);
                            const source = audioContext.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(audioContext.destination);
                            
                            source.addEventListener('ended', () => {
                                audioSourcesRef.current.delete(source);
                                if (audioSourcesRef.current.size === 0) {
                                    setIsSpeaking(false);
                                }
                            });
                            
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            audioSourcesRef.current.add(source);
                        }

                        if (message.serverContent?.turnComplete) {
                            onTurnCompleteRef.current(userTranscriptRef.current, mayaTranscriptRef.current);
                            userTranscriptRef.current = '';
                            mayaTranscriptRef.current = '';
                            setUserTranscript('');
                            setMayaTranscript('');
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session error:', e);
                        setStatus(SessionStatus.Error);
                        stopSession();
                    },
                    onclose: () => {
                        stopSession();
                    },
                },
            });
        } catch (error) {
            console.error('Failed to start session:', error);
            setStatus(SessionStatus.Error);
        }
    }, [studentName, stopSession]);
    
    useEffect(() => {
        return () => {
            stopSession();
        };
    }, [stopSession]);

    return { status, startSession, stopSession, userTranscript, mayaTranscript, isSpeaking };
};
