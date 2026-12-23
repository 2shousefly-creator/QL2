/** The ridge line stays anchored to the insignia when the page scrolls. */
export function RankLandscape() {
  return (
    <div className="rank-landscape" aria-hidden="true">
      <svg viewBox="0 0 1080 320" preserveAspectRatio="none" fill="currentColor">
        <path opacity=".13" d="M0 112l56 20 72-41 44 13 82-34 29 18 18-3 55 39 41-12 43 27 19-4 81 36 102-42 45-34 31 14 32-16 60-6 65-35 80 52 80-8 45 7v217H0z" />
        <path opacity=".24" d="M0 160l84-38 65 17 61-12 22 9 42-14 26 4 28-18 31 23 25 4 21 17 13-3 73 31 49-6 65-11 31-28 15-2 24-29 27 27 15 4 37 28 39-13 26-21 42 6 44-39 40 14 32-5 103 49v166H0z" />
        <path opacity=".32" d="M328 108l31 23 25 4 21 17-30-7-19-7-5 3zm347-4-8 24-31 24-24 5 24-22 15-2z" />
        <path fill="#0b131e" opacity=".54" d="M0 149l96-8 66 28 98-16 24 8 36-2 32 14 33-7 31 16 24 2 28 13 39-10 33 16 88-14 72-33 28-4 55-20 85 32 87-17 125-28v201H0z" />
        <path fill="#101720" opacity=".86" d="M0 179l93 37 158-30 60 9 68-7 75 28 49 10 37-1 67 6 35-16 82-21 49-4 41-16 79-5 90 17 97-24v158H0z" />
        <g stroke="currentColor" fill="none" opacity=".68">
          <path strokeDasharray="3 5" d="M540 239Q750 193 683 174T675 104" />
          <path d="M675 104V80l17 6-17 5" fill="currentColor" />
          <path d="M325 69h10m-5-5v10m366 99h8m-4-4v8M392 97h6m-3-3v6M620 54h6m-3-3v6" />
        </g>
      </svg>
    </div>
  );
}
