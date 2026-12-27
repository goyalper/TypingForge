// The station name board: Hindi above English, black on yellow, as on every railway platform in India.
export default function Board({ hindi, english, aside, progress, level = 'h1', small = false }) {
  const longest = Math.max((hindi || '').length, (english || '').length);
  const Heading = level;
  return <section className={'board' + (longest > 24 ? ' board-long' : longest > 14 ? ' board-medium' : '') + (small ? ' board-small' : '')}>
    <div className="board-face">
      <Heading className="board-names">
        {hindi && <span lang="hi">{hindi}</span>}
        {english && <span className={hindi ? 'board-english' : 'board-english board-only'} lang="en">{english}</span>}
      </Heading>
      {aside && <div className="board-aside">{aside}</div>}
    </div>
    {progress !== undefined && <div className="board-track" role="progressbar" aria-label="Passage typed" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress)}><i style={{ width: progress + '%' }} /></div>}
  </section>;
}
