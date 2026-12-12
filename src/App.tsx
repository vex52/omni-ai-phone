import React, { useState } from 'react';
import { ChatView } from './components/ChatView';
import { KeysModal } from './components/KeysModal';
import { SidebarDrawer } from './components/SidebarDrawer';
import { SkillsModal } from './components/SkillsModal';
import { VideoStudioModal } from './components/VideoStudioModal';
import { useAppStore } from './store/useAppStore';

export const App: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  const { activeConversationId, addMessage } = useAppStore();

  return (
    <div className="mx-auto h-full w-full max-w-2xl bg-surface-950 shadow-2xl">
      <ChatView
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenKeys={() => setKeysOpen(true)}
        onOpenSkills={() => setSkillsOpen(true)}
        onOpenVideo={() => setVideoOpen(true)}
      />

      <SidebarDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpenKeys={() => setKeysOpen(true)}
        onOpenSkills={() => setSkillsOpen(true)}
        onOpenVideo={() => setVideoOpen(true)}
      />

      <KeysModal open={keysOpen} onClose={() => setKeysOpen(false)} />
      <SkillsModal open={skillsOpen} onClose={() => setSkillsOpen(false)} />
      <VideoStudioModal
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        onInsertVideoIntoChat={(prompt, videoUrl, model, provider) => {
          addMessage(activeConversationId, {
            id: `vid-msg-${Date.now()}`,
            role: 'assistant',
            content: `Video oluşturuldu: **${prompt}**`,
            modelUsed: model,
            providerUsed: provider,
            videoResult: {
              jobId: `vid-${Date.now()}`,
              provider: provider as never,
              model,
              prompt,
              status: 'completed',
              videoUrl,
              createdAt: Date.now(),
            },
            createdAt: Date.now(),
          });
        }}
      />
    </div>
  );
};

export default App;
