'use client'

import { useState, useEffect, useRef } from 'react'

interface Message {
  role: 'user' | 'agent'
  text: string
}

export default function Home() {
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [conversation, setConversation] = useState<Message[]>([])
  const [isSupported, setIsSupported] = useState(true)

  const recognitionRef = useRef<any>(null)
  const synthRef = useRef<SpeechSynthesis | null>(null)

  useEffect(() => {
    // Check if browser supports Web Speech API
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      const speechSynthesis = window.speechSynthesis

      if (!SpeechRecognition || !speechSynthesis) {
        setIsSupported(false)
        return
      }

      // Initialize speech recognition
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'

      recognition.onresult = (event: any) => {
        let interimTranscript = ''
        let finalTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' '
          } else {
            interimTranscript += transcript
          }
        }

        setTranscript(finalTranscript || interimTranscript)

        // If we have a final transcript, process it
        if (finalTranscript.trim()) {
          processUserInput(finalTranscript.trim())
        }
      }

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error)
        if (event.error === 'no-speech') {
          // Restart listening if no speech detected
          return
        }
        setIsListening(false)
      }

      recognition.onend = () => {
        if (isListening) {
          recognition.start() // Restart if still in listening mode
        }
      }

      recognitionRef.current = recognition
      synthRef.current = speechSynthesis
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  const processUserInput = (text: string) => {
    // Add user message to conversation
    const userMessage: Message = { role: 'user', text }
    setConversation(prev => [...prev, userMessage])

    // Generate agent response
    const response = generateResponse(text)
    const agentMessage: Message = { role: 'agent', text: response }

    // Add agent message to conversation
    setConversation(prev => [...prev, agentMessage])

    // Speak the response
    speakText(response)

    // Clear transcript after processing
    setTranscript('')
  }

  const generateResponse = (userInput: string): string => {
    const input = userInput.toLowerCase()

    // Simple rule-based responses
    if (input.includes('hello') || input.includes('hi')) {
      return "Hello! I'm your voice agent. How can I help you today?"
    } else if (input.includes('how are you')) {
      return "I'm doing great, thank you for asking! How can I assist you?"
    } else if (input.includes('what is your name')) {
      return "I'm a voice-enabled AI agent. You can call me Voice Agent!"
    } else if (input.includes('time')) {
      const now = new Date()
      return `The current time is ${now.toLocaleTimeString()}`
    } else if (input.includes('date')) {
      const now = new Date()
      return `Today's date is ${now.toLocaleDateString()}`
    } else if (input.includes('weather')) {
      return "I don't have access to real-time weather data, but I hope it's nice where you are!"
    } else if (input.includes('joke')) {
      const jokes = [
        "Why don't scientists trust atoms? Because they make up everything!",
        "Why did the scarecrow win an award? He was outstanding in his field!",
        "What do you call a bear with no teeth? A gummy bear!"
      ]
      return jokes[Math.floor(Math.random() * jokes.length)]
    } else if (input.includes('thank')) {
      return "You're welcome! Is there anything else I can help you with?"
    } else if (input.includes('bye') || input.includes('goodbye')) {
      return "Goodbye! Have a great day!"
    } else if (input.includes('help')) {
      return "I can respond to greetings, tell you the time and date, share jokes, and have simple conversations. Try asking me something!"
    } else {
      const responses = [
        "That's interesting! Tell me more.",
        "I understand. How else can I help you?",
        "Got it! What would you like to know?",
        "I hear you. Is there something specific I can assist with?",
        "Interesting point! Anything else on your mind?"
      ]
      return responses[Math.floor(Math.random() * responses.length)]
    }
  }

  const speakText = (text: string) => {
    if (!synthRef.current) return

    // Cancel any ongoing speech
    synthRef.current.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.volume = 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    synthRef.current.speak(utterance)
  }

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setTranscript('')
      recognitionRef.current.start()
      setIsListening(true)
    }
  }

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel()
      setIsSpeaking(false)
    }
  }

  const clearConversation = () => {
    setConversation([])
    setTranscript('')
    stopListening()
    stopSpeaking()
  }

  if (!isSupported) {
    return (
      <div className="container">
        <div className="main-card">
          <h1>🎙️ Voice Agent</h1>
          <p className="subtitle" style={{ color: '#ef4444' }}>
            Sorry, your browser doesn't support the Web Speech API.
            Please try using Chrome, Edge, or Safari.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="main-card">
        <h1>🎙️ Voice Agent</h1>
        <p className="subtitle">Speak naturally and I'll respond!</p>

        <div className={`status ${isListening ? 'listening' : ''} ${isSpeaking ? 'speaking' : ''}`}>
          {isListening && '🎤 Listening...'}
          {isSpeaking && '🔊 Speaking...'}
          {!isListening && !isSpeaking && '⏸️ Ready'}
        </div>

        <div className="controls">
          {!isListening ? (
            <button
              onClick={startListening}
              className="btn btn-primary"
              disabled={isSpeaking}
            >
              <span>🎤</span>
              Start Listening
            </button>
          ) : (
            <button
              onClick={stopListening}
              className="btn btn-danger"
            >
              <span>⏹️</span>
              Stop Listening
            </button>
          )}

          {isSpeaking && (
            <button
              onClick={stopSpeaking}
              className="btn btn-danger"
            >
              <span>🔇</span>
              Stop Speaking
            </button>
          )}

          <button
            onClick={clearConversation}
            className="btn btn-secondary"
            disabled={isListening || isSpeaking}
          >
            <span>🗑️</span>
            Clear
          </button>
        </div>

        {transcript && (
          <div className="transcript-box">
            <div className="transcript-label">Current Transcript:</div>
            <div className="transcript-text">{transcript}</div>
          </div>
        )}

        {conversation.length > 0 && (
          <div className="conversation">
            <div className="transcript-label" style={{ marginBottom: '1rem' }}>
              Conversation History:
            </div>
            {conversation.map((message, index) => (
              <div
                key={index}
                className={`message message-${message.role}`}
              >
                <div className="message-role">
                  {message.role === 'user' ? '👤 You' : '🤖 Agent'}
                </div>
                <div>{message.text}</div>
              </div>
            ))}
          </div>
        )}

        <div className="footer">
          Click "Start Listening" and speak to begin!
        </div>
      </div>
    </div>
  )
}
