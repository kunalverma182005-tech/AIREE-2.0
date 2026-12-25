import { AnimatePresence, motion } from 'framer-motion';
import { AireeProvider, useAiree } from './context/AireeContext';
import { AppShell } from './components/layout/AppShell';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { AiChatPage } from './pages/AiChatPage';
import { AgentActivityPage } from './pages/AgentActivityPage';
import { TaskExecutionPage } from './pages/TaskExecutionPage';
import { CalendarPage } from './pages/CalendarPage';
import { RemindersPage } from './pages/RemindersPage';
import { MemoryExplorerPage } from './pages/MemoryExplorerPage';
import { ConversationHistoryPage } from './pages/ConversationHistoryPage';
import { SettingsPage } from './pages/SettingsPage';

function ActivePageRouter() {
  const { activePage } = useAiree();

  const renderPage = () => {
    switch (activePage) {
      case 'command-center':
        return <CommandCenterPage />;
      case 'chat':
        return <AiChatPage />;
      case 'agent-activity':
        return <AgentActivityPage />;
      case 'task-execution':
        return <TaskExecutionPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'reminders':
        return <RemindersPage />;
      case 'memory':
        return <MemoryExplorerPage />;
      case 'history':
        return <ConversationHistoryPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activePage}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        {renderPage()}
      </motion.div>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <AireeProvider>
      <AppShell>
        <ActivePageRouter />
      </AppShell>
    </AireeProvider>
  );
}

export default App;
