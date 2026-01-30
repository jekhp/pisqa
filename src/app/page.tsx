"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Mic, Play, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Status = "idle" | "listening" | "processing" | "unsupported" | "error";

type HistoryItem = {
  id: number;
  type: "command" | "response" | "error" | "info";
  text: string;
  time: string;
};

const commands: Record<string, string> = {
  hola: "¡Hola! ¿En qué puedo ayudarte hoy?",
  "quién eres": "Soy tu asistente virtual, creado con tecnologías web modernas.",
  "cómo te llamas": "Soy tu asistente virtual, creado con tecnologías web modernas.",
  "dónde vives": "Vivo en tu navegador web, siempre listo para asistirte.",
};

export default function Home() {
  const [isMounted, setIsMounted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const addHistoryItem = useCallback((type: HistoryItem["type"], text: string) => {
    const time = new Date().toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setHistory((prev) => [...prev, { id: Date.now(), type, text, time }]);
  }, []);

  const speak = useCallback((text: string) => {
      if (!("speechSynthesis" in window)) {
        addHistoryItem("error", "Tu navegador no soporta síntesis de voz.");
        return;
      }
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "es-ES";
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voices = speechSynthesis.getVoices();
      const spanishVoice =
        voices.find(
          (voice) =>
            voice.lang.includes("es") && voice.name.toLowerCase().includes("natural")
        ) || voices.find((voice) => voice.lang.includes("es"));

      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }
      
      utterance.onend = () => setStatus("idle");
      speechSynthesis.speak(utterance);
    }, [addHistoryItem]
  );
  
  const processCommand = useCallback((transcript: string) => {
    addHistoryItem("command", transcript);
    setStatus("processing");

    const normalizedTranscript = transcript.toLowerCase().trim();
    let matchedCommand = null;

    for (const command in commands) {
      if (normalizedTranscript.includes(command)) {
        matchedCommand = command;
        break;
      }
    }

    if (matchedCommand) {
      const response = commands[matchedCommand];
      addHistoryItem("response", response);
      speak(response);
    } else {
      const sorry = "Lo siento, solo reconozco los comandos de la lista. Prueba diciendo 'Hola'.";
      addHistoryItem("info", sorry);
      speak(sorry);
    }
  }, [addHistoryItem, speak]);


  const startListening = useCallback(() => {
    if (status === "listening" || !recognitionRef.current) return;
    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error("Error al iniciar reconocimiento:", error);
      setStatus("error");
      addHistoryItem("error", "Error al acceder al micrófono. Verifica los permisos.");
    }
  }, [status, addHistoryItem]);
  

  useEffect(() => {
    setIsMounted(true);
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus("unsupported");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.lang = "es-ES";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setStatus("listening");
    recognition.onend = () => {
        if(status === 'listening'){
             setStatus("idle");
        }
    };
    recognition.onerror = (event) => {
      console.error("Error de reconocimiento:", event.error);
      let errorMessage = `Error: ${event.error}`;
      if (event.error === 'not-allowed') {
        errorMessage = 'Permiso de micrófono denegado. Permite el acceso para usar el asistente.';
      } else if (event.error === 'network') {
        errorMessage = 'Error de red. Verifica tu conexión a internet.';
      } else if (event.error === 'no-speech'){
        errorMessage = 'No se detectó voz. Inténtalo de nuevo.';
      }
      addHistoryItem('error', errorMessage);
      setStatus("error");
      setTimeout(() => setStatus('idle'), 3000);
    };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      processCommand(transcript);
    };

    recognitionRef.current = recognition;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && status === 'idle') {
        e.preventDefault();
        startListening();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);

  }, [processCommand, startListening, addHistoryItem, status]);

  const statusInfo = {
    idle: {
      text: "Listo para escuchar",
      dotClass: "bg-green-500",
      pulse: false,
    },
    listening: {
      text: "Escuchando... Habla ahora",
      dotClass: "bg-yellow-500",
      pulse: true,
    },
    processing: {
      text: "Procesando...",
      dotClass: "bg-blue-500",
      pulse: true,
    },
    unsupported: {
      text: "Reconocimiento de voz no soportado",
      dotClass: "bg-red-500",
      pulse: false,
    },
    error: {
      text: "Error",
      dotClass: "bg-red-500",
      pulse: false,
    }
  };


  if (!isMounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white font-['Inter']">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <header className="text-center mb-12 pt-8">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-blue-400 via-cyan-300 to-purple-400 bg-clip-text text-transparent mb-4">
            Asistente AI Gratuito
          </h1>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto">
            Un asistente de voz moderno que funciona 100% en tu navegador.
          </p>
        </header>

        <div className="text-center mb-8">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-gray-800/50 backdrop-blur-sm border border-gray-700">
            <div className={cn("w-3 h-3 rounded-full mr-2 transition-colors", statusInfo[status].dotClass, statusInfo[status].pulse && "animate-pulse")}></div>
            <span className="text-sm font-medium">{statusInfo[status].text}</span>
          </div>
          <p className="text-gray-400 text-sm mt-2">Haz clic en el círculo o presiona ESPACIO para hablar</p>
        </div>

        <div className="flex justify-center items-center my-16">
          <div className="relative">
            {status === "idle" && (
              <div className="absolute inset-0">
                <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20 animate-ping"></div>
                <div className="absolute inset-4 rounded-full border-2 border-blue-500/15 animate-ping animation-delay-700"></div>
              </div>
            )}
            <Button
              id="assistant-circle"
              onClick={startListening}
              disabled={status !== "idle"}
              className={cn(
                "relative w-60 h-60 md:w-72 md:h-72 rounded-full bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 shadow-2xl shadow-blue-500/30 flex items-center justify-center transition-all duration-300 hover:shadow-blue-500/40 hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-blue-500/50 p-0",
                status === "listening" ? "listening-mode" : "pulse-glow",
                status !== "idle" && "cursor-not-allowed"
              )}
            >
              <div id="mic-indicator" className={cn(
                "absolute -top-2 -right-2 w-12 h-12 rounded-full bg-gradient-to-r from-red-500 to-pink-500 flex items-center justify-center shadow-lg transition-transform duration-300",
                status === "listening" ? "scale-100" : "scale-0"
              )}>
                <Mic className="w-6 h-6 text-white" />
              </div>

              <div id="circle-icon" className="transition-all duration-300">
                {status === "listening" ? (
                  <Mic className="w-24 h-24 text-white/90 animate-pulse" />
                ) : (
                  <Play className="w-24 h-24 text-white/90" style={{ transform: 'translateX(5%)' }}/>
                )}
              </div>
            </Button>
          </div>
        </div>

        <div className="max-w-3xl mx-auto mt-16 space-y-12">
          <div className="backdrop-blur-md bg-white/5 rounded-2xl p-6 border border-white/10 shadow-xl">
            <h2 className="text-2xl font-bold mb-6 text-center bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Comandos Disponibles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="command-card group p-4 rounded-xl bg-gradient-to-r from-blue-500/10 to-transparent border border-blue-500/20 hover:border-blue-500/40 transition-all duration-300">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-500/20 mb-3 mx-auto group-hover:scale-110 transition-transform">
                  <span className="text-2xl">👋</span>
                </div>
                <h3 className="font-bold text-lg text-center mb-2">Saludar</h3>
                <p className="text-center text-gray-300 text-sm">Di: <code className="bg-gray-800 px-2 py-1 rounded">"Hola"</code></p>
              </div>
              <div className="command-card group p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-transparent border border-purple-500/20 hover:border-purple-500/40 transition-all duration-300">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-purple-500/20 mb-3 mx-auto group-hover:scale-110 transition-transform">
                  <span className="text-2xl">🤖</span>
                </div>
                <h3 className="font-bold text-lg text-center mb-2">Presentación</h3>
                <p className="text-center text-gray-300 text-sm">Di: <code className="bg-gray-800 px-2 py-1 rounded">"Quién eres"</code></p>
              </div>
              <div className="command-card group p-4 rounded-xl bg-gradient-to-r from-cyan-500/10 to-transparent border border-cyan-500/20 hover:border-cyan-500/40 transition-all duration-300">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-cyan-500/20 mb-3 mx-auto group-hover:scale-110 transition-transform">
                  <span className="text-2xl">🏠</span>
                </div>
                <h3 className="font-bold text-lg text-center mb-2">Localización</h3>
                <p className="text-center text-gray-300 text-sm">Di: <code className="bg-gray-800 px-2 py-1 rounded">"Dónde vives"</code></p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6">
            <h3 className="font-bold text-lg mb-4 text-center">Historial de Interacción</h3>
            <div id="command-history" className="min-h-48 max-h-96 overflow-y-auto space-y-4 p-4 rounded-lg bg-gray-900/50 border border-gray-700/30">
              {history.length === 0 ? (
                 <div className="text-center py-8 text-gray-400">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-r from-blue-500/20 to-purple-500/20 mb-4">
                      <Mic className="w-8 h-8"/>
                    </div>
                    <p className="text-gray-300 mb-2">Aquí aparecerán los comandos reconocidos</p>
                    <p className="text-sm">Intenta decir "Hola"</p>
                 </div>
              ) : (
                history.map((item) => {
                  const itemClasses = {
                    command: "bg-gradient-to-r from-blue-900/30 to-purple-900/30 border-blue-500/30",
                    response: "bg-gradient-to-r from-green-900/20 to-cyan-900/20 border-green-500/30",
                    info: "bg-gradient-to-r from-gray-800/20 to-gray-700/20 border-gray-600/30",
                    error: "bg-gradient-to-r from-red-900/30 to-pink-900/20 border-red-500/30",
                  };
                  const badgeClasses = {
                    command: "bg-blue-500/20 text-blue-300",
                    response: "bg-green-500/20 text-green-300",
                    info: "bg-gray-500/20 text-gray-300",
                    error: "bg-red-500/20 text-red-300",
                  };
                  return (
                    <div key={item.id} className={cn("p-4 rounded-lg border", itemClasses[item.type])}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-gray-400">{item.time}</span>
                        <span className={cn("px-2 py-1 text-xs rounded-full font-medium capitalize", badgeClasses[item.type])}>{item.type === 'info' ? 'Asistente' : item.type}</span>
                      </div>
                       <p className="text-lg font-medium">{item.type === 'command' ? `"${item.text}"` : item.text}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <footer className="mt-16 pb-8 text-center text-gray-400 text-sm">
          <p>💡 Funciona en Chrome, Edge y otros navegadores modernos</p>
          <p className="mt-2">🎤 100% Gratuito - Sin APIs de pago - Todo se procesa localmente</p>
        </footer>
      </div>
    </div>
  );
}
