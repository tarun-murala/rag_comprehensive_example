"use client"

import { useState, useRef, useEffect } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Send, Database, Cpu, Layers, User, Bot, ThumbsUp, ThumbsDown, Activity, CheckCircle, AlertCircle } from "lucide-react"

interface RetrievedChunk {
  content: string
  metadata: any
  score: number
}

interface LatencyData {
  embedding: number
  retrieval: number
  llm: number
  total: number
}

interface ObservabilityData {
  query: string
  query_embedding_sample: number[]
  retrieved_chunks: RetrievedChunk[]
  full_prompt: string
  llm_response: string
  latency?: LatencyData
}

interface Message {
  role: 'user' | 'assistant'
  content: string
  observability?: ObservabilityData
  message_id?: string
  feedback?: 'up' | 'down' | null
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [selectedObservability, setSelectedObservability] = useState<ObservabilityData | null>(null)
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null)
  const [evaluating, setEvaluating] = useState(false)
  const [evalResults, setEvalResults] = useState<any>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!input.trim()) return

    const userMsg: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setLoading(true)

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg.content }),
      })
      const data = await res.json()

      const assistantMsg: Message = {
        role: 'assistant',
        content: data.response,
        observability: data.observability,
        message_id: data.message_id
      }
      setMessages(prev => [...prev, assistantMsg])
      setSelectedObservability(data.observability) // Auto-select latest
      setSelectedMessageId(data.message_id)
      setEvalResults(null) // Reset eval results
    } catch (error) {
      console.error("Chat failed", error)
    } finally {
      setLoading(false)
    }
  }

  const handleFeedback = async (messageId: string, score: number) => {
    // Optimistic update
    setMessages(prev => prev.map(msg =>
      msg.message_id === messageId
        ? { ...msg, feedback: score === 1 ? 'up' : 'down' }
        : msg
    ))

    try {
      await fetch("http://localhost:8000/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message_id: messageId, score }),
      })
    } catch (error) {
      console.error("Feedback failed", error)
    }
  }

  const handleEvaluate = async () => {
    if (!selectedObservability || !selectedMessageId) return
    setEvaluating(true)
    setEvalResults(null)

    try {
      const res = await fetch("http://localhost:8000/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: selectedObservability.query,
          context: selectedObservability.retrieved_chunks.map(c => c.content).join("\n"),
          answer: selectedObservability.llm_response,
          message_id: selectedMessageId
        }),
      })
      const data = await res.json()
      setEvalResults(data)
    } catch (error) {
      console.error("Eval failed", error)
    } finally {
      setEvaluating(false)
    }
  }

  return (
    <AppLayout>
      <div className="flex h-full">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col h-full relative">
          <div className="flex-1 overflow-y-auto p-6 space-y-6 pb-24">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50">
                <Bot className="h-12 w-12 mb-4" />
                <p>Start a conversation with your documents.</p>
              </div>
            )}
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  }`}>
                  {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div className="flex flex-col gap-1 max-w-[80%]">
                  <div
                    className={`p-4 rounded-lg text-sm leading-relaxed cursor-pointer transition-all ${msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border shadow-sm hover:shadow-md'
                      } ${msg.observability === selectedObservability ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => {
                      if (msg.observability) {
                        setSelectedObservability(msg.observability)
                        setSelectedMessageId(msg.message_id || null)
                        setEvalResults(null)
                      }
                    }}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  {msg.role === 'assistant' && msg.message_id && (
                    <div className="flex gap-2 ml-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className={`h-6 w-6 ${msg.feedback === 'up' ? 'text-green-500' : 'text-muted-foreground'}`}
                        onClick={() => msg.message_id && handleFeedback(msg.message_id, 1)}
                      >
                        <ThumbsUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={`h-6 w-6 ${msg.feedback === 'down' ? 'text-red-500' : 'text-muted-foreground'}`}
                        onClick={() => msg.message_id && handleFeedback(msg.message_id, -1)}
                      >
                        <ThumbsDown className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-4">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-card border p-4 rounded-lg shadow-sm">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background to-transparent">
            <div className="flex gap-2 max-w-3xl mx-auto">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask a question about your books..."
                className="shadow-lg"
              />
              <Button onClick={handleSend} disabled={loading} className="shadow-lg">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Observability Panel */}
        <div className="w-[400px] border-l bg-muted/30 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b bg-background flex justify-between items-center">
            <h2 className="font-semibold flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" /> RAG Inspector
            </h2>
            {selectedObservability && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleEvaluate}
                disabled={evaluating}
                className="h-7 text-xs"
              >
                {evaluating ? "Evaluating..." : "Evaluate Response"}
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {selectedObservability ? (
              <>
                {/* Eval Results */}
                {evalResults && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <h3 className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                      <Activity className="h-3 w-3" /> Evaluation Results
                    </h3>

                    {/* Faithfulness */}
                    <Card className="overflow-hidden border-l-4 border-l-blue-500">
                      <div className="p-3 bg-muted/30 flex justify-between items-center border-b">
                        <span className="text-xs font-bold uppercase text-muted-foreground">Faithfulness</span>
                        <span className="text-lg font-bold text-blue-600">{(evalResults.faithfulness.score * 100).toFixed(0)}%</span>
                      </div>
                      <div className="p-3 text-xs text-muted-foreground bg-card">
                        <p className="font-semibold mb-1">Reasoning:</p>
                        <p>{evalResults.faithfulness.reason || "No reasoning provided."}</p>
                      </div>
                    </Card>

                    {/* Relevance */}
                    <Card className="overflow-hidden border-l-4 border-l-green-500">
                      <div className="p-3 bg-muted/30 flex justify-between items-center border-b">
                        <span className="text-xs font-bold uppercase text-muted-foreground">Relevance</span>
                        <span className="text-lg font-bold text-green-600">{(evalResults.relevance.score * 100).toFixed(0)}%</span>
                      </div>
                      <div className="p-3 text-xs text-muted-foreground bg-card">
                        <p className="font-semibold mb-1">Reasoning:</p>
                        <p>{evalResults.relevance.reason || "No reasoning provided."}</p>
                      </div>
                    </Card>

                    {/* Completeness */}
                    <Card className="overflow-hidden border-l-4 border-l-orange-500">
                      <div className="p-3 bg-muted/30 flex justify-between items-center border-b">
                        <span className="text-xs font-bold uppercase text-muted-foreground">Completeness</span>
                        <span className="text-lg font-bold text-orange-600">{(evalResults.completeness.score * 100).toFixed(0)}%</span>
                      </div>
                      <div className="p-3 text-xs text-muted-foreground bg-card">
                        <p className="font-semibold mb-1">Reasoning:</p>
                        <p>{evalResults.completeness.reason || "No reasoning provided."}</p>
                      </div>
                    </Card>

                    {/* Input Details */}
                    <div className="pt-2">
                      <details className="text-xs group">
                        <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 select-none">
                          <span className="group-open:rotate-90 transition-transform">▶</span> View Evaluation Inputs
                        </summary>
                        <div className="mt-2 space-y-3 pl-2 border-l-2 ml-1">
                          <div>
                            <span className="font-semibold block text-muted-foreground">Query:</span>
                            <p className="bg-muted p-2 rounded mt-1">{selectedObservability.query}</p>
                          </div>
                          <div>
                            <span className="font-semibold block text-muted-foreground">Generated Answer:</span>
                            <p className="bg-muted p-2 rounded mt-1">{selectedObservability.llm_response}</p>
                          </div>
                          <div>
                            <span className="font-semibold block text-muted-foreground">Context (Top 3 Chunks):</span>
                            <div className="bg-muted p-2 rounded mt-1 max-h-40 overflow-y-auto text-[10px]">
                              {selectedObservability.retrieved_chunks.map((c, i) => (
                                <div key={i} className="mb-2 last:mb-0 border-b last:border-0 pb-2 last:pb-0 border-gray-200 dark:border-gray-700">
                                  <span className="font-bold">Chunk {i + 1}:</span> {c.content}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </details>
                    </div>
                  </div>
                )}

                {/* Latency Visualization */}
                {selectedObservability.latency && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                      <Activity className="h-3 w-3" /> Latency Breakdown ({selectedObservability.latency.total}s)
                    </h3>
                    <div className="flex h-2 w-full rounded-full overflow-hidden bg-muted">
                      <div
                        className="bg-blue-500 h-full"
                        style={{ width: `${(selectedObservability.latency.embedding / selectedObservability.latency.total) * 100}%` }}
                        title={`Embedding: ${selectedObservability.latency.embedding}s`}
                      />
                      <div
                        className="bg-green-500 h-full"
                        style={{ width: `${(selectedObservability.latency.retrieval / selectedObservability.latency.total) * 100}%` }}
                        title={`Retrieval: ${selectedObservability.latency.retrieval}s`}
                      />
                      <div
                        className="bg-orange-500 h-full"
                        style={{ width: `${(selectedObservability.latency.llm / selectedObservability.latency.total) * 100}%` }}
                        title={`LLM: ${selectedObservability.latency.llm}s`}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span className="text-blue-500">Embed: {selectedObservability.latency.embedding}s</span>
                      <span className="text-green-500">Retr: {selectedObservability.latency.retrieval}s</span>
                      <span className="text-orange-500">LLM: {selectedObservability.latency.llm}s</span>
                    </div>
                  </div>
                )}

                {/* Embedding Visualization */}
                <div className="space-y-2">
                  <h3 className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                    <Layers className="h-3 w-3" /> Query Embedding
                  </h3>
                  <div className="flex gap-0.5 flex-wrap bg-card p-2 rounded-md border">
                    {selectedObservability.query_embedding_sample.map((val, i) => (
                      <div
                        key={i}
                        className="h-6 w-1 rounded-full bg-primary transition-all duration-500"
                        style={{ opacity: Math.abs(val) * 8 + 0.1 }}
                        title={val.toString()}
                      />
                    ))}
                    <span className="text-[10px] text-muted-foreground ml-2 self-center">... (384 dims)</span>
                  </div>
                </div>

                {/* Retrieved Context */}
                <div className="space-y-2">
                  <h3 className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                    <Database className="h-3 w-3" /> Retrieved Context
                  </h3>
                  <div className="space-y-2">
                    {selectedObservability.retrieved_chunks.map((chunk, i) => (
                      <Card key={i} className="overflow-hidden">
                        <div className="bg-muted/50 px-3 py-1.5 border-b flex justify-between items-center">
                          <span className="text-xs font-medium truncate max-w-[200px]">{chunk.metadata.title}</span>
                          <Badge variant="outline" className="text-[10px] h-5">Chunk {i + 1}</Badge>
                        </div>
                        <div className="p-3 text-xs text-muted-foreground leading-relaxed">
                          {chunk.content}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Full Prompt */}
                <div className="space-y-2">
                  <h3 className="text-xs font-medium text-muted-foreground">Full Prompt</h3>
                  <div className="bg-slate-950 text-slate-50 p-3 rounded-md text-xs font-mono overflow-x-auto whitespace-pre-wrap max-h-60 overflow-y-auto">
                    {selectedObservability.full_prompt}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground text-center p-4">
                <Cpu className="h-8 w-8 mb-2 opacity-20" />
                <p className="text-sm">Select an assistant message to inspect the RAG pipeline details.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
