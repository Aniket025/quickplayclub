// All logos use the same palette. Placement and scoring live on the server.
(function (root) {
  const colors = {
    Red: '#e21b23', Orange: '#ff8200', Yellow: '#ffda00', Green: '#16a13a', Aqua: '#12dfd6',
    Blue: '#1555ed', Purple: '#8528da', Pink: '#ff82bc', Black: '#111111', White: '#ffffff'
  };
  root.Recall = { colors, palette: Object.keys(colors), hintCost: 5 };
})(globalThis);
