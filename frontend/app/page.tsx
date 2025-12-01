"use client"

import { useEffect, useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Book, FileText, RefreshCw, Plus, Search } from "lucide-react"

interface BookData {
    id: number
    filename: string
    title: string
    author: string
    status: "pending" | "processing" | "completed" | "failed"
    chunk_count: number
}

export default function Home() {
    const [books, setBooks] = useState<BookData[]>([])
    const [loading, setLoading] = useState(true)
    const [newBookFile, setNewBookFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)

    const fetchBooks = async () => {
        try {
            const res = await fetch("http://localhost:8000/books")
            const data = await res.json()
            setBooks(data)
        } catch (error) {
            console.error("Failed to fetch books", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchBooks()
    }, [])

    const handleUploadBook = async () => {
        if (!newBookFile) return

        setUploading(true)
        const formData = new FormData()
        formData.append("file", newBookFile)

        try {
            const res = await fetch("http://localhost:8000/upload", {
                method: "POST",
                body: formData,
            })
            if (res.ok) {
                setNewBookFile(null)
                // Reset file input manually if needed, or just let the user see the success via list update
                fetchBooks()
            } else {
                alert("Failed to upload book.")
            }
        } catch (error) {
            console.error("Failed to upload book", error)
        } finally {
            setUploading(false)
        }
    }

    return (
        <AppLayout>
            <div className="p-8 space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
                        <p className="text-muted-foreground">Manage your knowledge base and processed documents.</p>
                    </div>
                    <Button onClick={fetchBooks} variant="outline" size="icon">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Books</CardTitle>
                            <Book className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{books.length}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Processed Chunks</CardTitle>
                            <FileText className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {books.reduce((acc, book) => acc + book.chunk_count, 0)}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-8 md:grid-cols-3">
                    <Card className="md:col-span-2">
                        <CardHeader>
                            <CardTitle>Documents</CardTitle>
                            <CardDescription>List of all documents in the knowledge base.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Title</TableHead>
                                        <TableHead>Author</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Chunks</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                                Loading...
                                            </TableCell>
                                        </TableRow>
                                    ) : books.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                                No documents found. Add one to get started.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        books.map((book) => (
                                            <TableRow key={book.id}>
                                                <TableCell className="font-medium">
                                                    <div className="flex flex-col">
                                                        <span>{book.title || book.filename}</span>
                                                        <span className="text-xs text-muted-foreground">{book.filename}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>{book.author}</TableCell>
                                                <TableCell>
                                                    <Badge variant={
                                                        book.status === 'completed' ? 'default' :
                                                            book.status === 'processing' ? 'secondary' :
                                                                book.status === 'failed' ? 'destructive' : 'outline'
                                                    }>
                                                        {book.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">{book.chunk_count}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Ingest New Document</CardTitle>
                            <CardDescription>Upload a text file from your computer.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Book File (Text)</label>
                                <Input
                                    type="file"
                                    accept=".txt"
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            setNewBookFile(e.target.files[0])
                                        }
                                    }}
                                />
                            </div>
                            <Button className="w-full" onClick={handleUploadBook} disabled={!newBookFile || uploading}>
                                {uploading ? (
                                    <>
                                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Uploading...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="mr-2 h-4 w-4" /> Upload & Process
                                    </>
                                )}
                            </Button>
                            <p className="text-xs text-muted-foreground">
                                Metadata (Title, Author) will be automatically extracted from the file header.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    )
}
