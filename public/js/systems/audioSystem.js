const sounds = {
  start: new Audio('/assets/sounds/start.wav'),
  score: new Audio('/assets/sounds/score.wav'),
  end: new Audio('/assets/sounds/end.wav')
};

export function play(name) {
  if (sounds[name]) {
    sounds[name].currentTime = 0;
    sounds[name].play();
  }
}
