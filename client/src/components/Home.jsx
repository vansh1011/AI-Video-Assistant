import AddVideo from "./AddVideo.jsx";
import Waveform from "./Waveform.jsx";

export default function Home({ onAdd }) {
  return (
    <section className="home">
      <div className="home-inner">
        <Waveform progress={0.62} />
        <h1>Ask your video anything.</h1>
        <p>Paste a link. We transcribe it once, then you can ask about any part of it in plain English.</p>
        <AddVideo onAdd={onAdd} />
        <ol className="steps">
          <li><strong>Listen</strong>The audio is downloaded and transcribed on your machine.</li>
          <li><strong>Index</strong>The transcript is split up and made searchable by meaning.</li>
          <li><strong>Ask</strong>Answers come only from what was said in the video.</li>
        </ol>
      </div>
    </section>
  );
}
