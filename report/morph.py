import sys, zipfile, re, shutil
src, dst = sys.argv[1], sys.argv[2]
T = '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition spd="slow"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>'
zin = zipfile.ZipFile(src); zout = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
n = 0
for it in zin.infolist():
    d = zin.read(it.filename)
    m = re.match(r'ppt/slides/slide(\d+)\.xml$', it.filename)
    if m and int(m.group(1)) > 1:
        s = d.decode('utf8')
        if '<p:timing' in s: s = s.replace('<p:timing', T + '<p:timing', 1)
        else: s = s.replace('</p:sld>', T + '</p:sld>')
        d = s.encode('utf8'); n += 1
    zout.writestr(it, d)
zout.close(); print('morph on', n, 'slides')
