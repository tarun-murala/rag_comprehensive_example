"use client"

import { useEffect, useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Activity, Database, Server, BookOpen, Layers } from "lucide-react"

interface StatsData {
    total_books: number
    total_chunks: number
    vector_db_status: string
    system_health: string
}

export default function ObservabilityPage() {
    const [stats, setStats] = useState<StatsData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch("http://localhost:8000/stats")
                const data = await res.json()
                setStats(data)
            } catch (error) {
                console.error("Failed to fetch stats", error)
            } finally {
                setLoading(false)
            }
        }
        fetchStats()

        // Poll every 10 seconds
        const interval = setInterval(fetchStats, 10000)
        return () => clearInterval(interval)
    }, [])

    return (
        <AppLayout>
            <div className="p-8 space-y-8">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <Activity className="h-8 w-8 text-purple-500" />
                        Observability Dashboard
                    </h2>
                    <p className="text-muted-foreground">Real-time monitoring of system health and RAG pipeline metrics.</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-l-4 border-l-blue-500">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Books</CardTitle>
                            <BookOpen className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{loading ? "..." : stats?.total_books}</div>
                            <p className="text-xs text-muted-foreground">Documents indexed</p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-green-500">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Chunks</CardTitle>
                            <Layers className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{loading ? "..." : stats?.total_chunks}</div>
                            <p className="text-xs text-muted-foreground">Vector embeddings stored</p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-orange-500">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Vector DB Status</CardTitle>
                            <Database className="h-4 w-4 text-orange-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold capitalize">{loading ? "..." : stats?.vector_db_status}</div>
                            <p className="text-xs text-muted-foreground">Qdrant connection</p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-red-500">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">System Health</CardTitle>
                            <Server className="h-4 w-4 text-red-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold capitalize">{loading ? "..." : stats?.system_health}</div>
                            <p className="text-xs text-muted-foreground">Overall API status</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Placeholder for future charts */}
                <Card>
                    <CardHeader>
                        <CardTitle>Query Latency (Mock)</CardTitle>
                        <CardDescription>Historical latency of RAG pipeline queries.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[200px] flex items-center justify-center bg-muted/20 rounded-md border-dashed border-2">
                        <p className="text-muted-foreground text-sm">Chart visualization coming soon...</p>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    )
}
