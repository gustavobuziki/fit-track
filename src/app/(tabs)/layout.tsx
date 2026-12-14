import { BottomNav, SideNav } from '@/components/ui/BottomNav'

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-20 lg:pl-64 lg:[--app-width:64rem]">
      <SideNav />
      {children}
      <BottomNav />
    </div>
  )
}
