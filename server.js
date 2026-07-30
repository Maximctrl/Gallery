const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.get('/api/spotify/playlist', async function(req, res) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const playlistId = process.env.SPOTIFY_PLAYLIST_ID;

  if (!clientId || !clientSecret || !playlistId) {
    return res.status(500).json({ error: 'Spotify credentials are not configured.' });
  }

  try {
    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64')
      },
      body: 'grant_type=client_credentials'
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.status(401).json({ error: 'Spotify token request failed.' });
    }

    const playlistRes = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=20`, {
      headers: {
        Authorization: 'Bearer ' + tokenData.access_token
      }
    });

    const responseText = await playlistRes.text();
    let playlistData = {};

    try {
      playlistData = JSON.parse(responseText);
    } catch (error) {
      return res.json({ tracks: [], error: 'Spotify returned an invalid response.' });
    }

    const tracks = (playlistData.items || []).map(function(item) {
      const track = item.track;
      if (!track) return null;
      return {
        name: track.name,
        artists: (track.artists || []).map(function(artist) { return artist.name; }).join(', '),
        preview_url: track.preview_url
      };
    }).filter(Boolean);

    return res.json({ tracks: tracks });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.use(express.static(__dirname));

app.get('/', function(req, res) {
  res.sendFile(path.join(__dirname, '3DArtMuseum.htm'));
});

app.listen(port, function() {
  console.log('Spotify gallery server running on http://localhost:' + port);
});
