"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Book, MessageSquare, LayoutDashboard, Settings, Activity } from "lucide-react"

export function AppSidebar() {
    const pathname = usePathname()

    const links = [
        {
            href: "/",
            label: "Dashboard",
            icon: LayoutDashboard,
            color: "text-blue-500",
            bgColor: "bg-blue-500/10",
            hoverColor: "hover:bg-blue-500/10",
        },
        {
            href: "/chat",
            label: "Chat",
            icon: MessageSquare,
            color: "text-green-500",
            bgColor: "bg-green-500/10",
            hoverColor: "hover:bg-green-500/10",
        },
        {
            href: "/observability",
            label: "Observability",
            icon: Activity,
            color: "text-purple-500",
            bgColor: "bg-purple-500/10",
            hoverColor: "hover:bg-purple-500/10",
        },
    ]

    return (
        <div className="flex h-screen w-64 flex-col border-r bg-card">
            <div className="p-6">
                <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight">
                    <Book className="h-6 w-6 text-primary" />
                    <span>PG19 RAG</span>
                </h1>
            </div>
            <div className="flex-1 px-4 py-2">
                <nav className="flex flex-col gap-2">
                    {links.map((link) => {
                        const Icon = link.icon
                        const isActive = pathname === link.href
                        return (
                            <Link key={link.href} href={link.href}>
                                <Button
                                    variant="ghost"
                                    className={cn(
                                        "w-full justify-start gap-2 transition-all duration-200",
                                        isActive
                                            ? cn("font-medium", link.bgColor, link.color)
                                            : cn("text-muted-foreground", link.hoverColor, `hover:${link.color}`)
                                    )}
                                >
                                    <Icon className={cn("h-4 w-4", isActive ? link.color : "text-muted-foreground group-hover:text-current")} />
                                    {link.label}
                                </Button>
                            </Link>
                        )
                    })}
                </nav>
            </div>
            <div className="p-4 border-t">
                <Button variant="ghost" className="w-full justify-start gap-2 text-muted-foreground">
                    <Settings className="h-4 w-4" />
                    Settings
                </Button>
            </div>
        </div>
    )
}
