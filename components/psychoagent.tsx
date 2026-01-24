'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Message {
  id: string;
  role: 'user' | 'psychiatrist';
  content: string;
  timestamp: Date;
  emotion?: string;
}

interface SessionData {
  sessionId: string;
  startTime: Date;
  messages: Message[];
  moodHistory: number[];
  keyTopics: string[];
}

export const PsychiatristAgent = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionData, setSessionData] = useState<SessionData>({
    sessionId: generateSessionId(),
    startTime: new Date(),
    messages: [],
    moodHistory: [],
    keyTopics: [],
  });
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Initialize with greeting
  useEffect(() => {
    const greeting = createAgentResponse(
      "Hello, I'm Dr. Synapse, your AI psychiatrist. I'm here to listen and support you. How are you feeling today?"
    );
    setMessages([greeting]);
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: input,
      timestamp: new Date(),
      emotion: detectMoodFromText(input),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Process user input and generate response
      const response = await generateTherapeuticResponse(input, messages, sessionData);
      const agentMessage = createAgentResponse(response);

      setMessages((prev) => [...prev, agentMessage]);
      updateSessionData(userMessage);
    } catch (error) {
      console.error('Error generating response:', error);
      const errorMessage = createAgentResponse(
        "I apologize for the interruption. Could you please rephrase that? I want to make sure I understand you correctly."
      );
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const updateSessionData = (message: Message) => {
    setSessionData((prev) => ({
      ...prev,
      messages: [...prev.messages, message],
      moodHistory: message.emotion ? [...prev.moodHistory, getMoodScore(message.emotion)] : prev.moodHistory,
      keyTopics: extractKeyTopics([...prev.messages, message]),
    }));
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dr. Synapse</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">AI Psychiatrist & Mental Health Counselor</p>
        <div className="flex gap-4 mt-3 text-xs">
          {sessionData.keyTopics.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Topics:</span>
              {sessionData.keyTopics.slice(-3).map((topic) => (
                <span key={topic} className="bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100 px-2 py-1 rounded">
                  {topic}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <ScrollArea className="flex-1 p-6 overflow-auto">
        <div className="flex flex-col gap-4 max-w-4xl mx-auto">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <Card
                className={`max-w-md p-4 shadow-sm ${
                  message.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                <p className={`text-xs mt-2 ${message.role === 'user' ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </Card>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <Card className="bg-white dark:bg-slate-700 p-4 shadow-sm">
                <div className="flex gap-2">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 p-6 shadow-lg">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Share your thoughts..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !input.trim()} className="px-6">
            Send
          </Button>
        </form>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
          💬 This is an AI-assisted conversation. For emergencies, please contact emergency services.
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// AGENT LOGIC & HELPER FUNCTIONS
// ============================================================================

function createAgentResponse(content: string): Message {
  return {
    id: generateId(),
    role: 'psychiatrist',
    content,
    timestamp: new Date(),
  };
}

async function generateTherapeuticResponse(
  userInput: string,
  conversationHistory: Message[],
  sessionData: SessionData
): Promise<string> {
  // Analyze user input
  const intent = analyzeIntent(userInput);
  const emotionalTone = detectMoodFromText(userInput);
  const keyPhrases = extractKeyPhrases(userInput);

  // Build context from conversation history
  const recentContext = conversationHistory.slice(-4).map((m) => `${m.role}: ${m.content}`).join('\n');

  // Generate response based on intent and therapeutic techniques
  const response = await generateResponse(
    {
      intent,
      emotionalTone,
      keyPhrases,
      userInput,
      recentContext,
      sessionDuration: getSessionDuration(sessionData.startTime),
    },
    sessionData
  );

  return response;
}

async function generateResponse(
  context: {
    intent: string;
    emotionalTone: string;
    keyPhrases: string[];
    userInput: string;
    recentContext: string;
    sessionDuration: number;
  },
  sessionData: SessionData
): Promise<string> {
  // For now, use rule-based responses with therapeutic techniques
  // In production, this would call an LLM API

  const responses: Record<string, (phrases: string[], tone: string) => string> = {
    greeting: () => "That's good to hear. I'm here to listen. What's on your mind today?",
    
    emotional_distress: (phrases, tone) => {
      const isAnxious = tone.includes('anxious') || phrases.some((p) => p.toLowerCase().includes('worried'));
      const isSad = tone.includes('sad') || phrases.some((p) => p.toLowerCase().includes('sad'));

      if (isAnxious) {
        return "I hear that you're feeling anxious. Let's take a moment to explore what's triggering these feelings. Can you tell me more about the situation?";
      }
      if (isSad) {
        return "It sounds like you're going through a difficult time. I want you to know that these feelings are valid. Would you like to talk about what's been happening?";
      }
      return "I can sense that something is weighing on you. I'm here to listen without judgment. What would you like to discuss?";
    },

    positive_reflection: (phrases, tone) => {
      return `That's wonderful to hear. It's great that you're thinking about ${phrases[0] || 'this'}. How has this positive change impacted you?`;
    },

    seeking_advice: (phrases, tone) => {
      return `I appreciate your trust in asking for guidance. Rather than telling you what to do, I'd like to help you explore your own thoughts and feelings. What do you think might be a good approach?`;
    },

    stress_or_overwhelm: (phrases, tone) => {
      return "When we're overwhelmed, it can feel like everything is too much at once. Let's break things down. What feels most pressing right now?";
    },

    self_reflection: (phrases, tone) => {
      return "That's a great observation about yourself. Self-awareness is an important part of personal growth. What do you think is driving these feelings?";
    },

    relationships: (phrases, tone) => {
      return "Relationships can be complex and emotionally charged. Can you tell me more about what's happening in this relationship and how it's affecting you?";
    },

    work_or_career: (phrases, tone) => {
      return "Career and work situations can significantly impact our mental health. What specific aspects of your situation are most challenging for you?";
    },

    grief_or_loss: (phrases, tone) => {
      return "Loss and grief are profound experiences. I'm truly sorry you're going through this. Would you like to talk about what you've lost and how you're coping?";
    },

    default: (phrases, tone) => {
      const activeListening = [
        "Tell me more about that.",
        "I'm listening. How does that make you feel?",
        "That sounds important. Can you help me understand better?",
        "What do you think is at the root of this?",
      ];
      return activeListening[Math.floor(Math.random() * activeListening.length)];
    },
  };

  const generator = responses[context.intent] || responses.default;
  return generator(context.keyPhrases, context.emotionalTone);
}

function analyzeIntent(input: string): string {
  const lowerInput = input.toLowerCase();

  const intentMap: Record<string, string[]> = {
    greeting: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'],
    emotional_distress: ['anxious', 'nervous', 'stressed', 'worried', 'scared', 'afraid', 'depressed', 'sad', 'unhappy'],
    positive_reflection: ['better', 'good', 'happy', 'proud', 'successful', 'accomplishment'],
    seeking_advice: ['should i', 'what should', 'help me', 'guidance', 'advice', 'what do you think'],
    stress_or_overwhelm: ['overwhelmed', 'stressed', 'too much', 'exhausted', 'burnt out'],
    self_reflection: ['i think', 'i feel', 'maybe', 'realize', 'understand'],
    relationships: ['relationship', 'partner', 'friend', 'family', 'colleague', 'conflict', 'argument'],
    work_or_career: ['work', 'job', 'career', 'boss', 'company', 'manager', 'promotion'],
    grief_or_loss: ['lost', 'death', 'died', 'miss', 'grief', 'mourning', 'passed away'],
  };

  for (const [intent, keywords] of Object.entries(intentMap)) {
    if (keywords.some((keyword) => lowerInput.includes(keyword))) {
      return intent;
    }
  }

  return 'default';
}

function detectMoodFromText(text: string): string {
  const lowerText = text.toLowerCase();

  const moods: Record<string, string[]> = {
    anxious: ['anxious', 'nervous', 'worried', 'scared', 'panicked', 'tense'],
    sad: ['sad', 'depressed', 'down', 'unhappy', 'miserable', 'broken'],
    angry: ['angry', 'furious', 'frustrated', 'irritated', 'annoyed', 'mad'],
    happy: ['happy', 'great', 'wonderful', 'awesome', 'amazing', 'excellent'],
    calm: ['calm', 'peaceful', 'relaxed', 'serene', 'tranquil'],
    confused: ['confused', 'lost', 'unclear', 'uncertain', 'bewildered'],
  };

  for (const [mood, keywords] of Object.entries(moods)) {
    if (keywords.some((keyword) => lowerText.includes(keyword))) {
      return mood;
    }
  }

  return 'neutral';
}

function extractKeyPhrases(text: string): string[] {
  // Simple keyword extraction (in production, use NLP library)
  const words = text.toLowerCase().split(/\s+/);
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be',
    'i', 'you', 'we', 'they', 'me', 'my', 'your', 'it', 'in', 'on', 'at', 'to', 'of',
  ]);

  return words.filter((word) => word.length > 3 && !stopWords.has(word)).slice(0, 5);
}

function extractKeyTopics(messages: Message[]): string[] {
  const allPhrases = messages
    .filter((m) => m.role === 'user')
    .flatMap((m) => extractKeyPhrases(m.content));

  const topicCount: Record<string, number> = {};
  allPhrases.forEach((phrase) => {
    topicCount[phrase] = (topicCount[phrase] || 0) + 1;
  });

  return Object.entries(topicCount)
    .filter(([, count]) => count >= 2)
    .map(([topic]) => topic)
    .slice(0, 5);
}

function getMoodScore(emotion: string): number {
  const scores: Record<string, number> = {
    happy: 5,
    calm: 4,
    neutral: 3,
    anxious: 2,
    sad: 1,
    angry: 2,
    confused: 2,
  };
  return scores[emotion] || 3;
}

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getSessionDuration(startTime: Date): number {
  return Math.floor((new Date().getTime() - startTime.getTime()) / 1000 / 60); // in minutes
}
