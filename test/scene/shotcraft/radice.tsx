// Composizioni dei test di fedeltà: tre demo di video-shotcraft (Apache 2.0, vedi LICENSE) copiate senza modifiche
// dal prototipo del motore. Gli id corrispondono alle cartelle test/riferimenti/<id>/ (render Remotion 1920×1080 a 30 fps).
import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { PaperTitleCard, PAPER_TITLE_CARD_DURATION } from './typography/paper-title-card/PaperTitleCard';
import { IconFieldColorize, ICON_FIELD_COLORIZE_DURATION } from './opening/icon-field-colorize/IconFieldColorize';
import { DroneDiveLanding, DRONE_DIVE_LANDING_DURATION } from './camera/space-camera-moves/DroneDiveLanding';

const Radice: React.FC = () => (
  <>
    <Composition id="paper" component={PaperTitleCard} durationInFrames={PAPER_TITLE_CARD_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="icone" component={IconFieldColorize} durationInFrames={ICON_FIELD_COLORIZE_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="drone" component={DroneDiveLanding} durationInFrames={DRONE_DIVE_LANDING_DURATION} fps={30} width={1920} height={1080} />
  </>
);

registerRoot(Radice);
