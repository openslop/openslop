-- Connector types take the content types' names: tts and voice are speech, sfx sound, stt captions, llm text.
update jobs set connector_type = case connector_type
  when 'tts' then 'speech'
  when 'sfx' then 'sound'
  when 'stt' then 'captions'
  when 'llm' then 'text'
end
where connector_type in ('tts', 'sfx', 'stt', 'llm');

-- Account default models are keyed by connector type. Voice wins over tts, since speech runs on its voice's model.
update auth.users set raw_user_meta_data = jsonb_set(
  raw_user_meta_data,
  '{models}',
  (raw_user_meta_data->'models') - array['tts', 'voice', 'sfx', 'stt', 'llm']
    || jsonb_strip_nulls(jsonb_build_object(
      'speech', coalesce(raw_user_meta_data#>'{models,voice}', raw_user_meta_data#>'{models,tts}'),
      'sound', raw_user_meta_data#>'{models,sfx}',
      'captions', raw_user_meta_data#>'{models,stt}',
      'text', raw_user_meta_data#>'{models,llm}'
    ))
)
where raw_user_meta_data->'models' ?| array['tts', 'voice', 'sfx', 'stt', 'llm'];

-- Nothing reads it: a version's element type says what it was generated on.
alter table element_history drop column connector_type;
