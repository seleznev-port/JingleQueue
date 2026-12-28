"""Run against Vite preview with dummy Supabase credentials only."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,parse_qs
base=__import__('os').getenv('TEST_URL','http://localhost:4173')
import json
# Isolated Phoenix relay for Supabase Broadcast. No remote sockets or DB writes.
rooms={}
def relay(ws):
    def receive(raw):
        msg=json.loads(raw)
        topic=msg['topic']
        room=rooms.setdefault(topic,set())
        if msg['event']=='phx_join':room.add(ws)
        if msg['event']=='phx_leave':room.discard(ws)
        ws.send(json.dumps(dict(msg,event='phx_reply',payload={'status':'ok','response':{}})))
        if msg['event']=='broadcast':
            for other in room-{ws}:
                other.send(json.dumps(dict(msg,ref=None,join_ref=None)))
    ws.on_message(receive)
rows=[]
errors=[]
queries=[]
def route(r):
    req=r.request
    url=urlparse(req.url)
    q=parse_qs(url.query)
    headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,DELETE,OPTIONS'}
    if req.method=='OPTIONS':return r.fulfill(headers=headers,status=204)
    if url.path.endswith('/usage'):return r.fulfill(json={'count':7})
    if url.path.endswith('/host'):return r.fulfill(status=204 if req.post_data=='12345' else 403)
    if url.path.endswith('/youtube'):
        if 'q' in q:queries.append(q['q'][0])
        if q.get('q')==['abba dancing queen']:return r.fulfill(status=429,json={})
        name=q.get('q',['One'])[0].title()
        vid='aaaaaaaaaaa' if name=='One' else 'bbbbbbbbbbb'
        if 'id' in q:return r.fulfill(json={'items':[]})
        return r.fulfill(json={'items':[{'id':{'videoId':vid},'snippet':{'title':name,'channelTitle':'Test'}}]})
    if url.path.endswith('/songs'):
        result=list(rows)
        if req.method=='POST':
            result=dict(req.post_data_json,id=str(len(rows)+1))
            rows.append(result)
        elif req.method=='DELETE':
            result=next(x for x in rows if x['id']==q['id'][0][3:])
            rows.remove(result)
        elif 'youtube_id' in q:result=[]
        elif 'limit' in q:result=rows[-1:]
        return r.fulfill(headers=headers,json=result)
    if url.path=='/iframe_api':
        return r.fulfill(content_type='application/javascript',body="""window.YT={PlayerState:{PLAYING:1,PAUSED:2,ENDED:0},Player:class {
        constructor(el,o){window.playerCreates=(window.playerCreates||0)+1;window.ev=o.events;window.vid=o.videoId;setTimeout(ev.onReady,0)}
        playVideo(){window.paused=false;ev.onStateChange({data:1})} pauseVideo(){window.paused=true} setVolume(v){window.volume=v} getPlayerState(){return -1}
        loadVideoById(id){window.vid=id;this.playVideo()} cueVideoById(id){window.vid=id}
        getCurrentTime(){return 2} destroy(){} }};
        window.onYouTubeIframeAPIReady()""")
    if req.url.startswith(base+'/'):return r.continue_()
    r.abort()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    g=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    h=b.new_page()
    for page in [g,h]:
        page.route('**/*',route)
        page.route_web_socket('**/*',relay)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(8000)
    g.goto(base)
    g.wait_for_url('**/join')
    g.reload()
    n=g.get_by_label('Никнейм')
    n.fill('Guest')
    n.press('Enter')
    h.clock.install()
    h.goto(base+'/party')
    pin=h.get_by_label('Host PIN')
    pin.fill('12345')
    pin.press('Enter')
    h.get_by_text('Join the queue',exact=True).first.wait_for()
    print('routes and gates')
    search=g.get_by_label('Search songs')
    h.get_by_text('Запросы к поиску YouTube за день · 7',exact=True).wait_for()
    g.get_by_text('Каталог песен',exact=False).first.click()
    picker=g.get_by_label('Выбрать исполнителя')
    picker.select_option(label='Новый год')
    g.get_by_label('Add Last Christmas to queue',exact=True).wait_for()
    picker.select_option(label='BTS')
    g.get_by_label('Add Dynamite to queue',exact=True).wait_for()
    assert not g.get_by_label('Add Last Christmas to queue',exact=True).count()
    search.fill('вильян династия')
    g.get_by_label('Add ДИНАСТИЯ to queue',exact=True).first.wait_for()
    assert not queries
    print('holiday collection, artist filter and alias')
    search.fill('  ABBA   Dancing Queen  ')
    song=g.get_by_label('Add Dancing Queen to queue',exact=True)
    song.wait_for()
    g.wait_for_timeout(800)
    assert not queries
    assert g.evaluate('document.documentElement.scrollWidth <= innerWidth')
    search.press('Enter')
    g.get_by_text('Достигнут лимит',exact=False).wait_for()
    assert queries==['abba dancing queen']
    song.wait_for()
    print('local filtering, quota fallback, counter')
    for title in ['One','Two']:
        search.fill(title)
        if title=='One':g.get_by_role('button',name='YouTube',exact=True).tap()
        else:search.press('Enter')
        g.get_by_label('Add '+title+' to queue').tap()
        g.wait_for_function("document.querySelector('[aria-label=\"Search songs\"]').value===''")
    h.wait_for_function("window.vid==='aaaaaaaaaaa'")
    assert len(rows)==2
    print('mobile search, quota, insert and host poll')
    h.evaluate('ev.onError({data:5})')
    h.get_by_label('Воспроизвести',exact=True).click()
    assert len(rows)==2
    h.evaluate('ev.onStateChange({data:0})')
    h.wait_for_function("window.vid==='bbbbbbbbbbb'")
    h.wait_for_timeout(300)
    assert len(rows)==1
    h.context.set_offline(True)
    h.wait_for_function('!navigator.onLine')
    h.evaluate('ev.onError({data:100})')
    h.wait_for_timeout(300)
    assert len(rows)==1
    rows[0]['title']='Recovered'
    h.context.set_offline(False)
    h.get_by_text('Recovered',exact=True).first.wait_for()
    print('offline retention and online refresh')
    h.reload()
    h.wait_for_function("window.vid==='bbbbbbbbbbb'")
    h.evaluate('ev.onAutoplayBlocked()')
    h.get_by_label('Воспроизвести',exact=True).click()
    h.get_by_label('Следующая песня').click()
    h.wait_for_timeout(500)
    assert not rows and not errors,(rows,errors)
    search.fill('ABBA Dancing Queen')
    song.tap()
    h.wait_for_function("window.vid==='xFrGuyw1V8s'")
    assert queries==['abba dancing queen','one','two']
    print('error recovery, auto advance, reload, autoplay block and delete')
    # Real file upload in the browser, but isolated fake Supabase relay.
    from base64 import b64decode
    key=h.evaluate("localStorage.getItem('jingle.photos.host.v1')")
    g.goto(base+'/join#photos='+key)
    g.reload()
    assert not g.get_by_role('button',name='Яндекс',exact=True).count()
    h.get_by_text('Приём фото открыт',exact=True).wait_for()
    creates=h.evaluate('window.playerCreates')
    for color in ['red','green','blue']:
        png=g.evaluate('''color => {const c=document.createElement('canvas');c.width=100;c.height=80;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,100,80);return c.toDataURL('image/png').split(',')[1]}''',color)
        g.locator('input[type=file]').set_input_files({'name':color+'.png','mimeType':'image/png','buffer':b64decode(png)})
        g.get_by_role('button',name='Отправить на экран').click()
        g.get_by_text('Фото получено ведущим!',exact=True).wait_for()
    moment=h.locator('[data-photo-position]')
    assert moment.get_attribute('data-photo-position')=='left'
    h.clock.fast_forward(12000)
    moment.wait_for(state='detached')
    h.clock.fast_forward(30000)
    assert moment.get_attribute('data-photo-position')=='center'
    h.clock.fast_forward(12000)
    moment.wait_for(state='detached')
    h.clock.fast_forward(30000)
    assert moment.get_attribute('data-photo-position')=='right'
    assert moment.locator('img').count()==3
    assert h.evaluate('window.vid')=='xFrGuyw1V8s'
    assert h.evaluate('window.playerCreates')==creates
    h.get_by_role('button',name='Скрыть показ фото').click()
    moment.wait_for(state='detached')
    h.get_by_role('button',name='Управлять',exact=True).click()
    h.get_by_role('button',name='Удалить фото Guest').first.click()
    h.get_by_text('Фото · 2',exact=True).wait_for()
    h.get_by_role('button',name='Включить показ фото').click()
    moment.wait_for()
    h.reload()
    h.get_by_text('Фото · 2',exact=True).wait_for()
    h.wait_for_function("window.vid==='xFrGuyw1V8s'")
    print('photo upload, timed positions, collage, display toggle, delete, persistence and uninterrupted player')

    rows.extend(dict(id=str(i),title='Song '+str(i),artist='Test',youtube_id=str(i)*11) for i in [3,4])
    h.get_by_role('button',name='Пульт',exact=True).click()
    h.get_by_text('Включить пульт',exact=True).click()
    link=h.get_by_label('Ссылка пульта')
    link.wait_for()
    url=link.input_value()
    assert url.startswith(base+'/remote/#session=') and '&' not in url
    g.goto(url)
    g.get_by_text('Подключён',exact=True).wait_for()
    assert '#' not in g.url
    g.wait_for_function("document.querySelectorAll('.song').length===2")
    for width in [320,375,390]:
        g.set_viewport_size({'width':width,'height':750})
        assert g.evaluate('document.documentElement.scrollWidth <= innerWidth')
    g.locator('#pause').tap()
    h.wait_for_function('window.paused===true')
    g.locator('#play').tap()
    h.wait_for_function('window.paused===false')
    g.locator('#volume').fill('37')
    h.wait_for_function('window.volume===37')
    g.get_by_label('Ниже').first.tap()
    g.wait_for_function("document.querySelector('.song').textContent.includes('Song 4')")
    g.once('dialog',lambda dialog:dialog.accept())
    g.get_by_label('Удалить песню').last.tap()
    g.wait_for_function("document.querySelectorAll('.song').length===1")
    g.locator('#skip').tap()
    h.wait_for_function("window.vid==='44444444444'")
    g.reload()
    g.get_by_text('Подключён',exact=True).wait_for()
    h.get_by_text('Новый код',exact=True).click()
    link.wait_for()
    assert link.input_value()!=url
    g.wait_for_function("document.querySelector('#skip').disabled",timeout=12000)
    assert len(rows)==1 and not errors,(rows,errors)
    print('remote pairing, playback, volume, reorder, delete, skip, reconnect and code rotation')
    b.close()
