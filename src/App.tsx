import React, { useState } from 'react';
import { ChatView } from './components/ChatView';
import { FuseModal } from './components/FuseModal';
import { KeysModal } from './components/KeysModal';
import { SidebarDrawer } from './components/SidebarDrawer';
import { SkillsModal } from './components/SkillsModal';
import { VideoStudioModal } from './components/VideoStudioModal';
import { useAppStore } from './store/useAppStore';
import { FuseProfile } from './types';

export const App: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [fuseOpen, setFuseOpen] = useState(false);
  const [editingFuse, setEditingFuse] = useState<FuseProfile | null>(null);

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
        onCreateFuse={() => {
          setEditingFuse(null);
          setFuseOpen(true);
        }}
        onEditFuse={(fuse) => {
          setEditingFuse(fuse);
          setFuseOpen(true);
        }}
      />

      <FuseModal
        open={fuseOpen}
        editingFuse={editingFuse}
        onClose={() => setFuseOpen(false)}
        onOpenKeys={() => setKeysOpen(true)}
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
