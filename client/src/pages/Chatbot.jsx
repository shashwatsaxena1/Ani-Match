import React from 'react';
import { useRef, useState } from 'react';
import { api } from '../services/api.js';
import AnimeCard from '../components/AnimeCard.jsx';
import { track } from '../services/activity.js';

const starters = [
  'Mujhe dark anime chahiye under 30 episodes',
  'Death Note jaisa kuch recommend karo',
  'मुझे emotional anime चाहिए जो rula de',
  'I want romance but not cringe',
  'Jujutsu Kaisen ke baad kya dekhu?'
];

function languageName(code) {
  if (code === 'hi') return 'Hindi';
  if (code === 'hinglish') return 'Hinglish';
  return 'English';
}

export default function Chatbot({ onOpen }) {
  const [message, setMessage] = useState('');
  const [conversation, setConversation] = useState([
    {
      role: 'bot',
      text: 'Hey! Main AniBot hoon. You can talk to me in Hindi, English, or Hinglish. Tell me your mood, favorite anime, genre, episode limit, or what you want to avoid.',
      suggestions: [],
      quickReplies: ['Kuch dark recommend karo', 'Romance but not cringe', '30 episodes se kam', 'Beginner friendly anime']
    }
  ]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  async function ask(text = message) {
    const prompt = text.trim();
    if (!prompt || loading) return;
    setMessage('');
    setConversation(value => [...value, { role: 'user', text: prompt, suggestions: [] }]);
    setLoading(true);
    try {
      const result = await api.chat(prompt);
      track('chat', { query: prompt, genres: result.analysis?.genres || [] });
      setConversation(value => [...value, {
        role: 'bot',
        text: result.reply,
        suggestions: result.suggestions,
        analysis: result.analysis,
        quickReplies: result.quickReplies || []
      }]);
    } catch (error) {
      setConversation(value => [...value, { role: 'bot', text: error.message, suggestions: [] }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <main className="chat-layout">
      <section className="chat-hero glass">
        <p className="eyebrow">AniMatch AI</p>
        <h1>Natural anime assistant</h1>
        <p>AniBot now understands Hindi, English, and Hinglish. It detects mood, genre, reference anime, episode limit, avoid rules, and your AniMatch activity taste profile.</p>
        <div className="bot-feature-list">
          <span>Hindi + Hinglish</span>
          <span>Mood detection</span>
          <span>Anime-like-X</span>
          <span>Avoid cringe/gore/long shows</span>
          <span>Personal taste aware</span>
        </div>
        <div className="starter-row">
          {starters.map(item => <button key={item} className="chip glow" onClick={() => ask(item)}>{item}</button>)}
        </div>
      </section>

      <section className="chat-window glass">
        <div className="messages">
          {conversation.map((item, index) => (
            <div key={index} className={`message ${item.role}`}>
              <p>{item.text}</p>
              {item.analysis && (
                <div className="analysis-pills">
                  <span>Language: {languageName(item.analysis.language)}</span>
                  {item.analysis.intent && <span>Intent: {item.analysis.intent}</span>}
                  {item.analysis.moodKeys?.length > 0 && <span>Mood: {item.analysis.moodKeys.join(', ')}</span>}
                  {item.analysis.genres?.length > 0 && <span>Genres: {item.analysis.genres.slice(0, 4).join(', ')}</span>}
                  {item.analysis.maxEpisodes && <span>Limit: under {item.analysis.maxEpisodes} eps</span>}
                </div>
              )}
              {item.suggestions?.length > 0 && (
                <div className="anime-grid recommendations">
                  {item.suggestions.map(anime => <AnimeCard key={anime.id} anime={anime} onOpen={onOpen} compact />)}
                </div>
              )}
              {item.quickReplies?.length > 0 && (
                <div className="quick-replies">
                  {item.quickReplies.map(reply => <button key={reply} onClick={() => ask(reply)}>{reply}</button>)}
                </div>
              )}
            </div>
          ))}
          {loading && <div className="message bot"><p>Thinking... mood, language, genre, episode limit, and your taste profile check kar raha hoon.</p></div>}
        </div>

        <form className="chat-form" onSubmit={event => { event.preventDefault(); ask(); }}>
          <input
            ref={inputRef}
            value={message}
            onChange={event => setMessage(event.target.value)}
            placeholder="Example: mujhe dark anime chahiye but zyada long nahi"
          />
          <button className="primary" disabled={loading}>Send</button>
        </form>
      </section>
    </main>
  );
}
