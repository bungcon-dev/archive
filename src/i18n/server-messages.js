// Translate protocol messages only, never album data or user-authored content.
const rows=[
 ['invalidRelease','올바른 발매판 ID가 필요합니다.','올바른 발매판 ID가 필요합니다.','有効なリリースIDが必要です。','A valid release ID is required.'],
 ['unsupportedFormat','지원하지 않는 음반 형식입니다.','지원하지 않는 음반 형식입니다.','対応していない音楽メディア形式です。','This record format is not supported.'],
 ['searchLength','제목과 아티스트는 각각 200자 이내로 입력해 주세요.','제목과 아티스트는 각각 200자 이내로 입력해 주세요.','タイトルとアーティストはそれぞれ200文字以内で入力してください。','Enter no more than 200 characters each for title and artist.'],
 ['searchRequired','앨범 제목 또는 아티스트를 입력해 주세요.','앨범 제목 또는 아티스트를 입력해 주세요.','アルバム名またはアーティストを入力してください。','Enter an album title or artist.'],
 ['invalidSearch','검색 형식 또는 페이지 값이 올바르지 않습니다.','검색 형식 또는 페이지 값이 올바르지 않습니다.','検索形式またはページ指定が正しくありません。','The search format or page is invalid.'],
 ['invalidResponse','음반 제공처의 응답이 올바르지 않습니다.','음반 제공처의 응답이 올바르지 않습니다.','音楽情報サービスからの応答が正しくありません。','The music data provider returned an invalid response.'],
 ['searchBusy','음반 검색이 진행 중입니다. 잠시 후 다시 시도해 주세요.','음반 검색이 진행 중입니다. 잠시 후 다시 시도해 주세요.','検索中です。しばらくしてからもう一度お試しください。','A search is in progress. Please try again shortly.'],
 ['releaseNotFound','발매판 정보를 찾을 수 없습니다.','발매판 정보를 찾을 수 없습니다.','リリース情報が見つかりません。','Release information was not found.'],
 ['providerBusy','음반 제공처가 혼잡합니다. 잠시 후 다시 시도해 주세요.','음반 제공처가 혼잡합니다. 잠시 후 다시 시도해 주세요.','音楽情報サービスが混み合っています。しばらくしてからお試しください。','The music data provider is busy. Please try again shortly.'],
 ['providerUnavailable','음반 제공처에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.','음반 제공처에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.','音楽情報サービスに接続できません。しばらくしてからお試しください。','Cannot connect to the music data provider. Please try again shortly.'],
 ['searchInterrupted','검색이 중단되었습니다. 다시 시도해 주세요.','검색이 중단되었습니다. 다시 시도해 주세요.','検索が中断されました。もう一度お試しください。','The search was interrupted. Please try again.'],
 ['releaseLoadFailed','음반 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.','음반 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.','音楽情報を読み込めませんでした。しばらくしてからお試しください。','Could not load record information. Please try again shortly.'],
 ['noCover','이 발매판에는 등록된 앞면 커버가 없습니다. 직접 업로드해 주세요.','이 발매판에는 등록된 앞면 커버가 없습니다. 직접 업로드해 주세요.','このリリースには表ジャケット画像が登録されていません。手動でアップロードしてください。','This release has no front cover. Please upload one manually.'],
 ['coverFetchFailed','커버를 가져오지 못했습니다. 음반 정보는 사용할 수 있으며 커버는 직접 업로드해 주세요.','커버를 가져오지 못했습니다. 음반 정보는 사용할 수 있으며 커버는 직접 업로드해 주세요.','ジャケット画像を取得できませんでした。音楽情報は利用できます。画像は手動でアップロードしてください。','Could not fetch the cover. Record information is available; upload a cover manually.'],
 ['coverTooLarge','Cover image must be at most 5 MB','커버 이미지는 5MB 이하여야 합니다.','ジャケット画像は5MB以下にしてください。','Cover images must be 5 MB or smaller.'],
 ['chooseImage','Choose a JPEG or PNG image','JPG 또는 PNG 이미지를 선택해 주세요.','JPEGまたはPNG画像を選択してください。','Choose a JPEG or PNG image.'],
 ['invalidImage','Choose a valid JPEG or PNG image','올바른 JPG 또는 PNG 이미지를 선택해 주세요.','有効なJPEGまたはPNG画像を選択してください。','Choose a valid JPEG or PNG image.'],
 ['imageFormat','Only JPEG and PNG images are supported','JPG와 PNG 이미지만 지원합니다.','JPEGとPNG画像のみ対応しています。','Only JPEG and PNG images are supported.'],
 ['imagePixels','Image dimensions exceed the 20 megapixel limit','이미지 크기가 2천만 픽셀 제한을 초과합니다.','画像サイズが2,000万画素の上限を超えています。','The image exceeds the 20-megapixel limit.'],
 ['coverMissing','Cover not found','커버를 찾을 수 없습니다.','ジャケット画像が見つかりません。','Cover not found.'],
 ['recordMissing','Record not found','음반을 찾을 수 없습니다.','レコードが見つかりません。','Record not found.'],
 ['validation','Please check the highlighted fields','입력 항목을 확인해 주세요.','入力内容を確認してください。','Please check the form fields.'],
 ['invalidRequest','Invalid request data','요청 데이터가 올바르지 않습니다.','リクエストのデータが正しくありません。','Invalid request data.'],
 ['resourceMissing','Resource not found','요청한 항목을 찾을 수 없습니다.','指定されたリソースが見つかりません。','Resource not found.'],
 ['method','Method not allowed','허용되지 않는 요청 방식입니다.','許可されていないリクエスト方式です。','This request method is not allowed.'],
 ['contentType','Unsupported content type','지원하지 않는 콘텐츠 형식입니다.','対応していないコンテンツ形式です。','Unsupported content type.'],
 ['requestFailed','The request could not be completed','요청을 완료하지 못했습니다. 다시 시도해 주세요.','リクエストを完了できませんでした。もう一度お試しください。','The request could not be completed. Please try again.'],
 ['authentication','Authentication required','로그인이 필요합니다.','ログインが必要です。','Please sign in.'],
 ['accessDenied','Access denied','접근 권한이 없습니다.','アクセス権限がありません。','Access denied.'],
 ['network','Failed to fetch','서버에 연결할 수 없습니다. 연결 상태를 확인해 주세요.','サーバーに接続できません。接続状況を確認してください。','Cannot connect to the server. Please check your connection.']
];
export const serverMessages={ko:{},ja:{},en:{}};
export const serverMessageKeys={};
for(const [id,raw,ko,ja,en] of rows){const key='server.'+id;serverMessageKeys[raw]=key;serverMessages.ko[key]=ko;serverMessages.ja[key]=ja;serverMessages.en[key]=en;}
for(const raw of ['Load failed','NetworkError when attempting to fetch resource.','Network request failed'])serverMessageKeys[raw]='server.network';
