import {
  LayoutDashboard,
  ChartColumnBig,
  Settings,
  Sun,
  Moon
} from "lucide-react"
import appIcon from "@/assets/icon.png"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { useTheme } from "./theme-provider"
import { Page } from "@/types"

const items: { title: string; id: Page; icon: any }[] = [
  {
    title: "Dashboard",
    id: "dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Graph",
    id: "graph",
    icon: ChartColumnBig,
  },
  {
    title: "Settings",
    id: "settings",
    icon: Settings,
  },
]

interface AppSidebarProps {
  activePage: Page
  onPageChange: (page: Page) => void
}

export function AppSidebar({ activePage, onPageChange }: AppSidebarProps) {
  const { state } = useSidebar()
  const { theme, setTheme } = useTheme()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-[4.5rem] flex items-center justify-center border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 w-full group-data-[collapsible=icon]:justify-center">
          <div className="flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sidebar-accent">
            <img src={appIcon} alt="Mohar Logo" className="size-full object-cover" />
          </div>
          {state === "expanded" && (
            <span className="truncate text-base font-semibold tracking-tight">Mohar</span>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3 py-5">
          <SidebarGroupLabel className="px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton 
                    tooltip={item.title} 
                    isActive={activePage === item.id}
                    onClick={() => onPageChange(item.id)}
                    className={activePage === item.id ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-muted-foreground hover:text-foreground"}
                  >
                    <item.icon className="size-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="flex flex-col gap-2 border-t border-sidebar-border p-3 group-data-[collapsible=icon]:p-2 items-center">
        <SidebarMenu>
          <SidebarMenuItem className="w-full">
            <SidebarMenuButton 
              tooltip={`Toggle ${theme === "dark" ? "Light" : "Dark"} Mode`}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span>{theme === "dark" ? "Light" : "Dark"} Mode</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarTrigger />
      </SidebarFooter>
    </Sidebar>
  )
}
