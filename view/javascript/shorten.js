$('.btn-shorten').on('click', () => {
  $.ajax({
    url: '/api/shorten',
    type: 'POST',
    dataType: 'JSON',
    data: { url: $('#url-field').val() },
    success(data) {
      const resultHTML = `<a class="result" href="${data.shortUrl}">${data.shortUrl}</a>`;
      $('#link').html(resultHTML);
      $('#link').hide().fadeIn('slow');
    },
    error(xhr) {
      const message = (xhr.responseJSON && xhr.responseJSON.error) || 'Something went wrong, try again';
      $('#link').text(message);
      $('#link').hide().fadeIn('slow');
    },
  });
});
