<div align="center">

<a href="https://umnuar.github.io">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dau-trang-toi.webp">
    <img src=".github/readme/dau-trang-sang.webp" alt="Đầu trang umnuar.github.io: tên Umnuar thành khối kính 3D đội mũ len, đọng tuyết, có thấu kính lướt qua" width="100%">
  </picture>
</a>

# umnuar.github.io

Trang cá nhân của Umnuar. Trắng đen, tối giản, có kính lỏng và tự thay đồ theo mùa.

**[Mở trang](https://umnuar.github.io)** · [English version](https://umnuar.github.io/en/) · [Cài đặt](https://umnuar.github.io/cai-dat/) · [Thuê mình làm web](https://umnuar.github.io/#lien-he)

</div>

## Có gì trong trang

- **Kính lỏng:** thấu kính bẻ cong và tán sắc chữ nằm dưới nó, thanh điều hướng trong suốt lấy màu của nền phía sau.
- **Sóng kính:** đổi sáng tối hay đổi tiếng Việt, tiếng Anh thì một vòng sóng lan ra từ chỗ bấm, đi tới đâu trang đổi tới đó.
- **Tên 3D:** khối chữ xoay theo chuột hoặc theo độ nghiêng của điện thoại, ánh sáng đổi theo giờ Việt Nam.
- **Bốn mùa và 12 ngày lễ:** cành cây, vật rơi, đồ đội trên chữ và biểu tượng trên tab đều đổi theo ngày. Tết, Giỗ Tổ, Vu Lan và Trung thu tính bằng âm lịch nên không phải cập nhật mỗi năm.
- **Tuyết đọng lại:** để trang mở càng lâu thì tuyết, hoa, lá đọng càng dày. Gạt bằng chuột hay ngón tay, hoặc lắc điện thoại cho rơi xuống.
- **Dùng thử tại chỗ:** tra một từ Xơ Đăng, nghe chép một câu tiếng Anh, trả lời một câu trong đề thi, gõ lệnh trong terminal mô phỏng.
- **Bảng lệnh:** bấm <kbd>Ctrl</kbd> <kbd>K</kbd> hoặc <kbd>⌘</kbd> <kbd>K</kbd> để đi tới mọi chỗ trong trang.

<table>
<tr>
<td width="50%"><a href="https://umnuar.github.io/?mua=tet"><img src=".github/readme/le-tet.webp" alt="Trang vào dịp Tết: hoa đào, hoa mai, lồng đèn, khăn đóng và dây pháo" width="100%"></a></td>
<td width="50%"><a href="https://umnuar.github.io/?mua=trungthu"><img src=".github/readme/le-trung-thu.webp" alt="Trang vào dịp Trung thu: trăng tròn, tai thỏ, bánh trung thu và đèn ông sao" width="100%"></a></td>
</tr>
<tr>
<td align="center">Tết</td>
<td align="center">Trung thu</td>
</tr>
<tr>
<td width="50%"><a href="https://umnuar.github.io/?mua=quockhanh"><img src=".github/readme/le-quoc-khanh.webp" alt="Trang vào dịp Quốc khánh: nón lá, cờ đỏ sao vàng và ngôi sao lớn" width="100%"></a></td>
<td width="50%"><a href="https://umnuar.github.io/?mua=noel"><img src=".github/readme/le-giang-sinh.webp" alt="Trang vào dịp Giáng sinh: mũ ông già Noel, dây đèn, cành thông và tuyết" width="100%"></a></td>
</tr>
<tr>
<td align="center">Quốc khánh</td>
<td align="center">Giáng sinh</td>
</tr>
</table>

## Xem thử mùa và ngày khác

Thêm tham số vào sau địa chỉ trang, ví dụ [`?mua=tet&gio=21`](https://umnuar.github.io/?mua=tet&gio=21).

| Tham số | Ý nghĩa |
| --- | --- |
| `mua` | Mùa: `xuan`, `ha`, `thu`, `dong`. Ngày lễ: `noel`, `nammoi`, `tet`, `phunu83`, `gioto`, `thongnhat`, `thieunhi`, `vulan`, `quockhanh`, `trungthu`, `phunu2010`, `nhagiao` |
| `ngay` | Một ngày bất kỳ, ví dụ `2027-02-06` |
| `gio` | Giờ trong ngày, từ `0` đến dưới `24` |
| `de` | Như thể trang đã mở sẵn bấy nhiêu phút, để xem tuyết đọng dày |

## Chạy trên máy

Trang viết bằng HTML, CSS và JavaScript thuần, không dùng thư viện và không có bước build. Chỉ cần một máy chủ tĩnh:

```sh
git clone https://github.com/Umnuar/umnuar.github.io
cd umnuar.github.io
python3 -m http.server 8000
```

Sau đó mở `http://localhost:8000`. Đẩy lên nhánh `main` là GitHub Pages tự đăng.

## Cấu trúc

```text
index.html          trang chính, tiếng Việt
en/                 bản tiếng Anh
cai-dat/            cách cài từng dự án
du-an/              chuyện làm từng dự án
404.html            trang báo không tìm thấy
assets/css/         một tệp CSS dùng chung
assets/js/
  lens, glass       thấu kính và thanh kính (WebGL2)
  theme, language   sáng tối, đổi tiếng ngay trên trang và sóng kính
  travel, swell     đi giữa các trang không tải lại, trang mới lan ra trong vòng sóng kính
  letters, sky      khối chữ 3D và ánh sáng theo giờ
  calendar, lunar   ngày lễ và âm lịch Việt Nam
  season, looks     trang trí từng mùa, từng ngày lễ
  pile, tilt        tuyết đọng, nghiêng và lắc điện thoại
  palette, terminal bảng lệnh và terminal mô phỏng
  sheets, bead      ba tấm kính của agent-rules và giọt kính theo chuột
  guide             chọn dự án, hệ điều hành và nút chép lệnh ở trang cài đặt
```

## Dễ tiếp cận

Bật giảm chuyển động thì mọi thứ đứng yên. Bật tương phản cao thì kính thành nền đặc. Tắt JavaScript vẫn đọc được nội dung chính. Trang trí mùa có thể tắt trong bảng lệnh.

## Giấy phép

Mã nguồn theo [giấy phép MIT](LICENSE).
