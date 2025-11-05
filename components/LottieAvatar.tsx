import React, { useEffect, useRef, useState } from 'react';
import Lottie, { LottieRefCurrentProps } from 'lottie-react';
import { AvatarState } from '../types';

interface LottieAvatarProps {
  state: AvatarState;
}

const LOTTIE_ANIMATION_URL = 'https://lottie.host/e907801b-5e8e-4388-a3bd-4555a2b0a6fd/G91hissZ6m.lottie';

const LottieAvatar: React.FC<LottieAvatarProps> = ({ state }) => {
  const lottieRef = useRef<LottieRefCurrentProps>(null);
  // Fix: The 'path' prop on the Lottie component is not recognized, likely due to the library version.
  // This has been updated to fetch the animation data from the URL and use the 'animationData' prop instead.
  const [animationData, setAnimationData] = useState<object | null>(null);

  useEffect(() => {
    fetch(LOTTIE_ANIMATION_URL)
      .then((response) => response.json())
      .then((data) => {
        setAnimationData(data);
      })
      .catch((error) => console.error('Error fetching Lottie animation:', error));
  }, []);

  useEffect(() => {
    if (lottieRef.current) {
      switch (state) {
        case AvatarState.Speaking:
          lottieRef.current.setSpeed(1.5);
          break;
        case AvatarState.Listening:
        case AvatarState.Idle:
        case AvatarState.Thinking:
        default:
          lottieRef.current.setSpeed(1);
          break;
      }
    }
  }, [state]);

  if (!animationData) {
    return null;
  }

  return (
    <Lottie
      lottieRef={lottieRef}
      animationData={animationData}
      loop={true}
      style={{ width: '100%', height: '100%' }}
    />
  );
};

export default LottieAvatar;
