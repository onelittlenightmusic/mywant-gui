import { useWords } from '@/lib/i18n';
import { cardWords } from '../cards.i18n';
import React from 'react';
import { Want } from '@/types/want';
import { WantCardPluginProps, registerWantCardPlugin } from '../registry';
import { WantCardLayout } from '../../WantCardLayout';

type WeatherCondition = 'sunny' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog' | 'default';

interface WeatherConfig {
  gradient: string;
  emoji: string;
  particles: string[];
  textColor: string;
  label: string;
}

const WEATHER_CONFIGS: Record<WeatherCondition, WeatherConfig> = {
  sunny: {
    gradient: 'linear-gradient(160deg, #f7b733 0%, #fc4a1a 40%, #ff6b35 70%, #ffd700 100%)',
    emoji: '☀️',
    particles: ['✦', '✦', '✦', '✦', '✦'],
    textColor: 'text-yellow-900',
    get label() { return cardWords.now().sunny; },
  },
  cloudy: {
    gradient: 'linear-gradient(160deg, #4b6cb7 0%, #6d8cc7 40%, #8fa8d8 70%, #b8cce4 100%)',
    emoji: '☁️',
    particles: ['☁', '☁', '☁', '☁'],
    textColor: 'text-blue-100',
    get label() { return cardWords.now().cloudy; },
  },
  rain: {
    gradient: 'linear-gradient(160deg, #1a1a2e 0%, #16213e 40%, #0f3460 70%, #1a3a5c 100%)',
    emoji: '🌧️',
    particles: ['|', '|', '|', '|', '|', '|', '|', '|'],
    textColor: 'text-blue-200',
    get label() { return cardWords.now().rain; },
  },
  snow: {
    gradient: 'linear-gradient(160deg, #74b9ff 0%, #a29bfe 40%, #dfe6e9 70%, #ffffff 100%)',
    emoji: '❄️',
    particles: ['❄', '❆', '❅', '❄', '❆', '❅'],
    textColor: 'text-blue-900',
    get label() { return cardWords.now().snow; },
  },
  storm: {
    gradient: 'linear-gradient(160deg, #0f0c29 0%, #302b63 40%, #24243e 70%, #1a1a2e 100%)',
    emoji: '⛈️',
    particles: ['⚡', '⚡', '⚡'],
    textColor: 'text-purple-200',
    get label() { return cardWords.now().storm; },
  },
  fog: {
    gradient: 'linear-gradient(160deg, #636e72 0%, #b2bec3 40%, #dfe6e9 70%, #f5f6fa 100%)',
    emoji: '🌫️',
    particles: ['~', '~', '~', '~', '~'],
    textColor: 'text-gray-700',
    get label() { return cardWords.now().fog; },
  },
  default: {
    gradient: 'linear-gradient(160deg, #667eea 0%, #764ba2 40%, #a29bfe 70%, #c4b5fd 100%)',
    emoji: '🌤️',
    particles: ['·', '·', '·', '·'],
    textColor: 'text-purple-100',
    get label() { return cardWords.now().weather; },
  },
};

interface ParticleProps {
  char: string;
  index: number;
  total: number;
  condition: WeatherCondition;
}

const Particle: React.FC<ParticleProps> = ({ char, index, total, condition }) => {
  const frac = index / total;
  const delay = `${(index * 0.4).toFixed(1)}s`;

  // Each condition uses its own animation and position strategy
  const isDrift = condition === 'cloudy' || condition === 'fog';
  const isFlash = condition === 'storm';
  const isFall = condition === 'rain' || condition === 'snow';
  const isPulse = condition === 'sunny' || condition === 'default';

  let animStyle: React.CSSProperties = { position: 'absolute', pointerEvents: 'none', userSelect: 'none' };

  if (isFall) {
    const duration = condition === 'rain' ? '1.2s' : '3s';
    animStyle = {
      ...animStyle,
      left: `${frac * 90 + 5}%`,
      top: '-10%',
      fontSize: condition === 'rain' ? '13px' : '16px',
      animation: `weather-fall ${duration} linear ${delay} infinite`,
      opacity: 0.8,
    };
  } else if (isDrift) {
    // Clouds and fog drift horizontally across the card
    const top = `${frac * 70 + 5}%`;
    const duration = condition === 'cloudy' ? `${5 + index}s` : `${7 + index}s`;
    animStyle = {
      ...animStyle,
      top,
      left: '-20%',
      fontSize: condition === 'cloudy' ? `${14 + index * 2}px` : '12px',
      animation: `weather-drift ${duration} linear ${delay} infinite`,
      opacity: condition === 'cloudy' ? 0.5 : 0.3,
    };
  } else if (isFlash) {
    const left = `${frac * 80 + 10}%`;
    const top = `${(index % 3) * 25 + 5}%`;
    animStyle = {
      ...animStyle,
      left,
      top,
      fontSize: '18px',
      animation: `weather-flash ${2 + index * 0.7}s ease-in-out ${delay} infinite`,
      opacity: 0,
    };
  } else if (isPulse) {
    const left = `${frac * 80 + 10}%`;
    const top = `${(index % 3) * 30 + 5}%`;
    animStyle = {
      ...animStyle,
      left,
      top,
      fontSize: '10px',
      animation: `weather-twinkle ${2.5 + index * 0.5}s ease-in-out ${delay} infinite`,
      opacity: 0,
    };
  }

  return <span style={animStyle}>{char}</span>;
};

export const WeatherContentSection: React.FC<WantCardPluginProps> = ({ want, isChild, isControl, isFocused }) => {
  const tr = useWords(cardWords);
  const condition = (GetWeatherCondition(want)) as WeatherCondition;
  const config = WEATHER_CONFIGS[condition] ?? WEATHER_CONFIGS.default;
  const weatherText = (want.state?.current?.weather_text as string)
    || (want.state?.current?.status as string)
    || '';
  const rawCity = (want.state?.current?.weather_city) || (want.spec?.params?.weather_city);
  const city = typeof rawCity === 'string' ? rawCity : '';

  const show = !isControl || isFocused;
  
  return (
    <>
      <style>{`
        @keyframes weather-fall {
          0%   { transform: translateY(0) rotate(0deg); opacity: 0; }
          10%  { opacity: 0.8; }
          90%  { opacity: 0.8; }
          100% { transform: translateY(130px) rotate(${condition === 'rain' ? '15deg' : '360deg'}); opacity: 0; }
        }
        @keyframes weather-drift {
          0%   { transform: translateX(0); opacity: 0; }
          10%  { opacity: 0.5; }
          90%  { opacity: 0.5; }
          100% { transform: translateX(140%); opacity: 0; }
        }
        @keyframes weather-flash {
          0%, 100% { opacity: 0; }
          10%, 12% { opacity: 1; }
          11%       { opacity: 0.2; }
        }
        @keyframes weather-twinkle {
          0%, 100% { opacity: 0; transform: scale(0.8); }
          50%       { opacity: 0.7; transform: scale(1.2); }
        }
        @keyframes weather-pulse {
          0%, 100% { opacity: 0.8; }
          50%       { opacity: 1; }
        }
      `}</style>
      <WantCardLayout
        content={
          <div
            className="h-full overflow-hidden relative rounded-xl"
            style={{ background: config.gradient }}
          >
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {config.particles.map((char, i) => (
                <Particle key={i} char={char} index={i} total={config.particles.length} condition={condition} />
              ))}
            </div>
            <div className="relative z-10 p-3 flex flex-col justify-between h-full">
              <div className="flex items-start justify-between">
                {city && (
                  <span className={`font-bold ${config.textColor}`} style={{ textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                    {city}
                  </span>
                )}
                {!city && <span />}
                <span
                  className="text-3xl"
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))', animation: 'weather-pulse 3s ease-in-out infinite' }}
                >
                  {config.emoji}
                </span>
              </div>
              {weatherText ? (
                <div className={`font-medium ${config.textColor}`} style={{ textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
                  {weatherText}
                </div>
              ) : (
                <div className={`opacity-60 ${config.textColor}`}>{tr.fetching}</div>
              )}
            </div>
          </div>
        }
      />
    </>
  );
};

function GetWeatherCondition(want: Want): WeatherCondition {
  const cond = want.state?.current?.weather_condition as string;
  if (cond && cond in WEATHER_CONFIGS) return cond as WeatherCondition;
  // Fallback: infer from weather_text if condition not yet set
  const text = ((want.state?.current?.weather_text as string) || '').toLowerCase();
  if (!text) return 'default';
  if (/thunder|storm|lightning|雷|嵐/.test(text)) return 'storm'; // i18n-ok: words matched in what the weather says
  if (/snow|blizzard|sleet|雪/.test(text)) return 'snow'; // i18n-ok: words matched in what the weather says
  if (/rain|shower|drizzle|雨/.test(text)) return 'rain'; // i18n-ok: words matched in what the weather says
  if (/fog|mist|haze|霧/.test(text)) return 'fog'; // i18n-ok: words matched in what the weather says
  if (/cloud|overcast|曇/.test(text)) return 'cloudy'; // i18n-ok: words matched in what the weather says
  if (/sun|clear|晴|fine/.test(text)) return 'sunny'; // i18n-ok: words matched in what the weather says
  return 'default';
}

// weather / weather_effect are rendered directly in WantCardContent via type detection.
// No plugin registration needed.

// Registered as well as built in (WantCardContent's TypeRenderer), so that what
// asks the registry for a weather want's card — the board's tile face — finds
// it. The card draws the same either way: a plugin's section in the same
// wrapper, its final result hidden as a type renderer's is.
registerWantCardPlugin({
  types: ['weather', 'weather_effect'],
  ContentSection: WeatherContentSection,
  hideFinalResult: true,
});
