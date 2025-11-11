const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { fetchE621Posts } = require('../../Scripts/e621-fetch');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('e621')
    .setDescription('Fetch posts from e621 for given tags')
    .addStringOption(option =>
      option.setName('tags')
        .setDescription('Tags to search for')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('limit')
        .setDescription('Number of posts to fetch (max 10)')
        .setRequired(false))
    .setNSFW(true),

  async execute(interaction) {
    const tags = interaction.options.getString('tags');
    let limit = parseInt(interaction.options.getString('limit'), 10);
    if (Number.isNaN(limit) || limit <= 0) limit = 3;
    // hard cap to avoid spamming
    if (limit > 10) limit = 10;

    await interaction.deferReply();

    let data;
    try {
      // fetch a pool of up to 50 posts so we can sample randomly if the search is large
      data = await fetchE621Posts(tags, 50);
    } catch (err) {
      return interaction.editReply('Failed to fetch posts: ' + (err && err.message ? err.message : String(err)));
    }

    const allPosts = (data && data.posts) || [];
    if (!allPosts || allPosts.length === 0) {
      return interaction.editReply('No posts found for the given tags.');
    }

    // If the returned pool is 50 (our fetch cap), assume the search likely has more than 50 results
    // and pick up to 10 random unique posts from the pool. Otherwise use the first `limit` posts.
    let posts;
    if (allPosts.length >= 50) {
      const pickCount = Math.min(limit || 3, 10);
      const selected = [];
      const used = new Set();
      while (selected.length < pickCount && used.size < allPosts.length) {
        const idx = Math.floor(Math.random() * allPosts.length);
        if (!used.has(idx)) {
          used.add(idx);
          selected.push(allPosts[idx]);
        }
      }
      posts = selected;
    } else {
      posts = allPosts.slice(0, Math.min(limit || 3, 10));
    }

    // Build detailed embeds for each post and send them one-by-one
    const embeds = posts.map(post => {
      const eb = new EmbedBuilder()
        .setTitle(`Post #${post.id}`)
        .setURL(`https://e621.net/posts/${post.id}`)
        .setColor(post.rating === 'e' ? 0xdb2777 : post.rating === 'q' ? 0xf59e0b : 0x10b981)
        .setFooter({ text: `Score: ${post.score?.total ?? 0} • Rating: ${post.rating ?? 'unknown'}` });

      // Image: prefer file.url, then preview
      const imageUrl = post.file?.url || post.preview?.url || null;
      if (imageUrl) eb.setImage(imageUrl);

      // Add useful fields
      try {
        if (post.tags) {
          const general = (post.tags.general || []).slice(0, 12).join(', ') || '—';
          const species = (post.tags.species || []).slice(0, 6).join(', ') || '—';
          const artist = (post.tags.artist || []).slice(0, 6).join(', ') || '—';
          eb.addFields(
            { name: 'General tags', value: general, inline: false },
            { name: 'Species', value: species, inline: true },
            { name: 'Artist(s)', value: artist, inline: true }
          );
        }
      } catch (e) {
        // ignore tag rendering errors
      }

      // Additional metadata
      if (post.file) {
        const size = post.file.size ? `${Math.round(post.file.size / 1024)} KB` : '—';
        const dims = post.file.width && post.file.height ? `${post.file.width}x${post.file.height}` : '—';
        eb.addFields({ name: 'File', value: `Resolution: ${dims}\nSize: ${size}`, inline: false });
      }

      if (post.uploader_name) eb.addFields({ name: 'Uploader', value: post.uploader_name, inline: true });
      if (post.created_at) eb.addFields({ name: 'Created', value: new Date(post.created_at * 1000).toUTCString(), inline: true });

      return eb;
    });

    // Send first embed via editReply, rest via followUp
    try {
      await interaction.editReply({ content: `Displaying ${embeds.length} detailed result(s) for: ${tags}`, embeds: [embeds[0]] });
      for (let i = 1; i < embeds.length; i++) {
        // small pause to reduce rate-limit pressure
        await new Promise(r => setTimeout(r, 250));
        await interaction.followUp({ embeds: [embeds[i]] });
      }
    } catch (err) {
      console.error('Failed to send detailed embeds:', err);
      return interaction.editReply('Failed to send detailed embeds. Try a smaller limit.');
    }
  }
};
