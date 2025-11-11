


async function fetchE621Posts(tags, limit = 5) {
    const apiUrl = process.env.API || 'http://localhost:5000/e621/posts';
    const url = new URL(apiUrl);
    url.searchParams.append('tags', tags);
    url.searchParams.append('limit', limit);
    const response = await fetch(url.toString());
    if (!response.ok) {
        throw new Error(`e621 API request failed: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    // Return the full parsed response so callers can inspect metadata if present
    console.log("----Fetched Posts (count):", Array.isArray(data.posts) ? data.posts.length : 0);
    return data; // { posts: [...], ... }

}

module.exports = { fetchE621Posts };