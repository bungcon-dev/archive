// Translate protocol messages only, never album data or user-authored content.
const rows=[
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
