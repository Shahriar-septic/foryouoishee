import { BouquetScene } from './components/scene/BouquetScene';
import { OverlayHUD } from './components/ui/OverlayHUD';
import { useInputControls } from './hooks/useInputControls';

export function App() {
  const controls = useInputControls();

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#2a1146]">
      <BouquetScene
        paused={controls.paused}
        reducedMotion={controls.reducedMotion}
        replayNonce={controls.replayNonce}
        letterOpen={controls.letterOpen}
        helpOpen={controls.helpOpen}
        onSignaturePhase={controls.setSignatureStarted}
        onScrollProgressChange={controls.handleSceneScrollProgress}
        onControlsReady={controls.registerCameraActions}
      />
      <OverlayHUD controls={controls} />
    </main>
  );
}

export default App;
