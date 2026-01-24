'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';

interface Message {
  id: string;
  role: 'user' | 'therapist';
  content: string;
  timestamp: Date;
  depressionLevel?: number;
}

interface DepressionSessionData {
  sessionId: string;
  startTime: Date;
  messages: Message[];
  depressionScores: number[];
  symptoms: string[];
  copingStrategies: string[];
  activitiesLogged: string[];
  averageDepressionLevel: number;
}

export const DepressionHandlingAgent = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [sessionData, setSessionData] = useState<DepressionSessionData>({
    sessionId: generateSessionId(),
    startTime: new Date(),
    messages: [],
    depressionScores: [],
    symptoms: [],
    copingStrategies: [],
    activitiesLogged: [],
    averageDepressionLevel: 5,
  });
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Initialize with greeting
  useEffect(() => {
    const greeting = createTherapistResponse(
      "Hello, I'm here to support you through depression. I understand that things can feel heavy and overwhelming right now. Let's talk about how you're feeling today. What's been on your mind?"
    );
    setMessages([greeting]);
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Add user message
    const depressionLevel = assessDepressionLevel(input);
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: input,
      timestamp: new Date(),
      depressionLevel,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Process user input and generate therapeutic response
      const response = await generateDepressionResponse(input, messages, sessionData);
      const therapistMessage = createTherapistResponse(response);

      setMessages((prev) => [...prev, therapistMessage]);
      updateSessionData(userMessage, response);
    } catch (error) {
      console.error('Error generating response:', error);
      const errorMessage = createTherapistResponse(
        "I'm here for you. Take your time. Would you like to share more about what you're experiencing?"
      );
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const updateSessionData = (message: Message, therapistResponse: string) => {
    const symptoms = extractSymptoms([...sessionData.messages, message]);
    const coping = extractCopingStrategies(therapistResponse);

    setSessionData((prev) => {
      const newScores = message.depressionLevel ? [...prev.depressionScores, message.depressionLevel] : prev.depressionScores;
      return {
        ...prev,
        messages: [...prev.messages, message],
        depressionScores: newScores,
        symptoms,
        copingStrategies: [...new Set([...prev.copingStrategies, ...coping])].slice(0, 5),
        averageDepressionLevel: newScores.length > 0 ? Math.round(newScores.reduce((a, b) => a + b) / newScores.length) : 5,
      };
    });
  };

  const handleLogActivity = (activity: string) => {
    const message: Message = {
      id: generateId(),
      role: 'user',
      content: `I just did: ${activity}`,
      timestamp: new Date(),
      depressionLevel: 4,
    };
    
    setMessages((prev) => [...prev, message]);
    
    const response = createTherapistResponse(
      `That's wonderful! ${activity} is a great step forward. Even small activities like this can help lift your mood. How did you feel while doing this?`
    );
    setMessages((prev) => [...prev, response]);

    setSessionData((prev) => ({
      ...prev,
      activitiesLogged: [...prev.activitiesLogged, activity],
    }));
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gradient-to-br from-purple-50 to-pink-50 dark:from-slate-900 dark:to-purple-900">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-purple-200 dark:border-purple-700 p-6 shadow-md">
        <h1 className="text-2xl font-bold text-purple-900 dark:text-purple-100">Depression Support Assistant</h1>
        <p className="text-sm text-purple-700 dark:text-purple-300">Compassionate guidance and coping strategies</p>

        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="bg-purple-50 dark:bg-purple-900 p-3 rounded">
            <p className="text-xs text-purple-600 dark:text-purple-300 font-semibold">Current Mood Level</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-2xl font-bold text-purple-900 dark:text-purple-100">{sessionData.averageDepressionLevel}/10</span>
              <Progress value={sessionData.averageDepressionLevel * 10} className="w-20" />
            </div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900 p-3 rounded">
            <p className="text-xs text-blue-600 dark:text-blue-300 font-semibold">Symptoms Identified</p>
            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-2">{sessionData.symptoms.length}</p>
          </div>
          <div className="bg-green-50 dark:bg-green-900 p-3 rounded">
            <p className="text-xs text-green-600 dark:text-green-300 font-semibold">Activities Done</p>
            <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-2">{sessionData.activitiesLogged.length}</p>
          </div>
        </div>

        {/* Symptoms Tags */}
        {sessionData.symptoms.length > 0 && (
          <div className="mt-3 flex gap-2 flex-wrap">
            {sessionData.symptoms.map((symptom) => (
              <span key={symptom} className="bg-red-100 dark:bg-red-900 text-red-900 dark:text-red-100 text-xs px-2 py-1 rounded-full">
                {symptom}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Quick Activity Buttons */}
      <div className="bg-white dark:bg-slate-800 border-b border-purple-100 dark:border-purple-700 px-6 py-3 overflow-x-auto">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Quick Activities (Behavioral Activation):</p>
        <div className="flex gap-2">
          {['Take a walk', 'Drink water', 'Journal', 'Stretch', 'Call a friend', 'Listen to music'].map((activity) => (
            <Button
              key={activity}
              size="sm"
              variant="outline"
              onClick={() => handleLogActivity(activity)}
              className="whitespace-nowrap text-xs"
            >
              + {activity}
            </Button>
          ))}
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
                    ? 'bg-purple-500 text-white'
                    : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 border-purple-200'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                {message.depressionLevel && message.role === 'user' && (
                  <div className="mt-2 text-xs flex items-center gap-2">
                    <span className={message.depressionLevel > 7 ? 'text-red-300' : 'text-purple-200'}>
                      Mood: {message.depressionLevel}/10
                    </span>
                  </div>
                )}
                <p className={`text-xs mt-2 ${message.role === 'user' ? 'text-purple-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </Card>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <Card className="bg-white dark:bg-slate-700 p-4 shadow-sm">
                <div className="flex gap-2">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="bg-white dark:bg-slate-800 border-t border-purple-200 dark:border-purple-700 p-6 shadow-lg">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-2 mb-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Share what you're feeling..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !input.trim()} className="px-6 bg-purple-600 hover:bg-purple-700">
            Send
          </Button>
        </form>
        <div className="max-w-4xl mx-auto">
          <p className="text-xs text-purple-600 dark:text-purple-300">
            💙 Remember: You're not alone. If you're having suicidal thoughts, please contact the National Suicide Prevention Lifeline: 988
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// DEPRESSION-SPECIFIC AGENT LOGIC
// ============================================================================

function createTherapistResponse(content: string): Message {
  return {
    id: generateId(),
    role: 'therapist',
    content,
    timestamp: new Date(),
  };
}

async function generateDepressionResponse(
  userInput: string,
  conversationHistory: Message[],
  sessionData: DepressionSessionData
): Promise<string> {
  // Analyze for depression-specific patterns
  const depressionPattern = detectDepressionPattern(userInput);
  const symptoms = extractSymptoms([...sessionData.messages]);
  const emotionalIntensity = assessDepressionLevel(userInput);

  const response = await generateTherapeuticDepressionResponse(
    {
      userInput,
      pattern: depressionPattern,
      emotionalIntensity,
      symptoms,
      sessionLength: getSessionDuration(sessionData.startTime),
    },
    sessionData
  );

  return response;
}

async function generateTherapeuticDepressionResponse(
  context: {
    userInput: string;
    pattern: string;
    emotionalIntensity: number;
    symptoms: string[];
    sessionLength: number;
  },
  sessionData: DepressionSessionData
): Promise<string> {
  const { userInput, pattern, emotionalIntensity, symptoms } = context;

  const responses: Record<string, () => string> = {
    hopelessness: () => {
      return `I hear that things feel hopeless right now. Depression often tells us lies about the future. Can we look at one small thing that might get slightly better if we address it today? Even tiny progress counts.`;
    },

    anhedonia: () => {
      return `Loss of interest in things you used to enjoy is a real symptom of depression. This doesn't mean those things won't matter again. Let's try some behavioral activation - doing activities even when motivation is low. What's one small thing you used to enjoy?`;
    },

    fatigue: () => {
      return `The exhaustion depression brings is real and valid. You don't have to do everything. What's the smallest, gentlest activity you could do right now? Even resting with intention is self-care.`;
    },

    negative_self_talk: () => {
      return `I notice you're being really hard on yourself. Depression amplifies self-criticism. Let's try something: if a friend said what you just said about yourself, what would you tell them? You deserve the same compassion.`;
    },

    isolation: () => {
      return `Depression often pushes us toward isolation, which makes things worse. Connection is medicine. Even a brief text to someone, or sitting near others, can help. Who's one person you trust?`;
    },

    suicidal_thoughts: () => {
      return `I'm genuinely concerned about what you're sharing. These thoughts are a sign you need immediate support. Please reach out to the 988 Suicide & Crisis Lifeline (call or text 988) or go to your nearest emergency room. You matter, and there are people trained to help right now. Will you reach out?`;
    },

    progress: () => {
      return `I'm noticing positive shifts in what you're sharing. That takes courage. Progress isn't always linear with depression, but you're moving in a good direction. What's one thing that helped recently?`;
    },

    overwhelm: () => {
      return `You sound overwhelmed. When depression hits, everything feels like too much. Let's break it down: of everything you mentioned, what's the ONE thing that, if it got better, would help the most?`;
    },

    sleep_issues: () => {
      return `Sleep problems and depression feed each other. Even if sleep feels impossible, we can work on sleep hygiene and gentle routines. What does your sleep look like right now?`;
    },

    default: () => {
      const activeResponses = [
        `That sounds really difficult. Depression makes everything harder. Can you tell me more about how this is affecting your daily life?`,
        `I'm hearing real pain in what you're sharing. You're showing courage by talking about it. What do you think would help even a little?`,
        `That's a lot to carry. You don't have to do it alone. What would feel most helpful right now - to talk more, or to try a small coping strategy?`,
        `Thank you for sharing that. Acknowledging what you're feeling is the first step. What's one thing, even tiny, that's been slightly better recently?`,
      ];
      return activeResponses[Math.floor(Math.random() * activeResponses.length)];
    },
  };

  const generator = responses[pattern] || responses.default;
  return generator();
}

function detectDepressionPattern(input: string): string {
  const lowerInput = input.toLowerCase();

  const patterns: Record<string, string[]> = {
    hopelessness: ['hopeless', 'pointless', 'no point', 'never get better', 'always be like this', 'nothing matters'],
    anhedonia: ['nothing fun', 'no interest', 'used to enjoy', 'don\'t enjoy', 'can\'t feel pleasure', 'numb'],
    fatigue: ['tired', 'exhausted', 'no energy', 'can\'t get out of bed', 'fatigue', 'drained', 'burnt out'],
    negative_self_talk: ['i\'m useless', 'i\'m worthless', 'i\'m stupid', 'i\'m a failure', 'i\'m broken', 'nobody likes me'],
    isolation: ['alone', 'isolated', 'no one understands', 'pushed everyone away', 'lonely', 'withdrawn'],
    suicidal_thoughts: ['kill myself', 'end it', 'suicide', 'suicidal', 'better off dead', 'hurt myself'],
    sleep_issues: ['can\'t sleep', 'insomnia', 'sleep too much', 'oversleeping', 'exhausted from sleep'],
    overwhelm: ['overwhelmed', 'can\'t handle', 'too much', 'breaking down', 'falling apart'],
    progress: ['better', 'improved', 'getting easier', 'less sad', 'more energy', 'helped me'],
  };

  for (const [pattern, keywords] of Object.entries(patterns)) {
    if (keywords.some((keyword) => lowerInput.includes(keyword))) {
      return pattern;
    }
  }

  return 'default';
}

function assessDepressionLevel(text: string): number {
  const lowerText = text.toLowerCase();

  let score = 5; // baseline

  // Negative indicators (increase depression score)
  const negativeIndicators = [
    ['hopeless', 'pointless', 'worthless', 'useless', 2],
    ['suicidal', 'kill myself', 'end it', 3],
    ['can\'t', 'impossible', 'never', 1],
    ['sad', 'depressed', 'unhappy', 1],
    ['tired', 'exhausted', 'no energy', 1],
    ['alone', 'isolated', 'nobody', 1],
  ];

  negativeIndicators.forEach(([indicators, increase]) => {
    const keywordArray = typeof indicators === 'string' ? [indicators] : indicators.toString().split(',');
    if (keywordArray.some((keyword: string) => lowerText.includes(keyword.toLowerCase()))) {
      score += increase as number;
    }
  });

  // Positive indicators (decrease depression score)
  const positiveIndicators = [
    ['better', 'improving', 'helped', 'progress', 2],
    ['happy', 'good', 'okay', 'fine', 1],
    ['did', 'tried', 'managed', 'got up', 1],
  ];

  positiveIndicators.forEach(([indicators, decrease]) => {
    const keywordArray = typeof indicators === 'string' ? [indicators] : indicators.toString().split(',');
    if (keywordArray.some((keyword: string) => lowerText.includes(keyword.toLowerCase()))) {
      score -= decrease as number;
    }
  });

  return Math.max(1, Math.min(10, score));
}

function extractSymptoms(messages: Message[]): string[] {
  const userMessages = messages.filter((m) => m.role === 'user');
  const symptoms = new Set<string>();

  const symptomMap: Record<string, string[]> = {
    Fatigue: ['tired', 'exhausted', 'no energy', 'can\'t get out of bed'],
    'Loss of Interest': ['nothing fun', 'no interest', 'used to enjoy'],
    Insomnia: ['can\'t sleep', 'insomnia'],
    Oversleeping: ['sleep too much', 'oversleeping'],
    'Negative Thoughts': ['stupid', 'worthless', 'useless', 'failure'],
    Isolation: ['alone', 'withdrawn', 'isolated'],
    Hopelessness: ['hopeless', 'pointless', 'never better'],
    Anxiety: ['worried', 'anxious', 'nervous'],
  };

  userMessages.forEach((msg) => {
    const lowerContent = msg.content.toLowerCase();
    Object.entries(symptomMap).forEach(([symptom, keywords]) => {
      if (keywords.some((keyword) => lowerContent.includes(keyword))) {
        symptoms.add(symptom);
      }
    });
  });

  return Array.from(symptoms);
}

function extractCopingStrategies(response: string): string[] {
  const strategies = new Set<string>();

  const strategyPatterns: Record<string, string[]> = {
    'Behavioral Activation': ['activity', 'walk', 'do something', 'activity'],
    'Self-Compassion': ['compassion', 'kind', 'gentle', 'deserve'],
    'Connection': ['reach out', 'talk', 'friend', 'support'],
    'Sleep Hygiene': ['sleep', 'rest'],
    'Mindfulness': ['mindful', 'present', 'moment'],
    'Professional Help': ['therapist', 'doctor', 'professional'],
  };

  const lowerResponse = response.toLowerCase();
  Object.entries(strategyPatterns).forEach(([strategy, keywords]) => {
    if (keywords.some((keyword) => lowerResponse.includes(keyword))) {
      strategies.add(strategy);
    }
  });

  return Array.from(strategies);
}

function generateSessionId(): string {
  return `depr_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getSessionDuration(startTime: Date): number {
  return Math.floor((new Date().getTime() - startTime.getTime()) / 1000 / 60); // in minutes
}
